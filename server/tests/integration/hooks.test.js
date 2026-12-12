import { afterEach, expect, it } from 'vitest';
import { create, replyJson } from '../helpers/groqMock.js';
import { analysis, api, incidentsUrl } from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();
afterEach(() => create.mockReset());

const postHook = (kind, body) => api.post('/api/hooks/' + kind).send(body);
const getIncident = (id) => api.get(incidentsUrl + '/' + id).expect(200);

it('creates a generic incident and reuses it when a duration changes', async () => {
  replyJson(analysis);
  const first = await postHook('generic', {
    log: 'Error: cache request timed out after 25 ms',
  });
  const repeat = await postHook('generic', {
    log: 'Error: cache request timed out after 40 ms',
  });

  expect(first.status).toBe(201);
  expect(first.body.saved).toMatchObject([
    { _id: expect.any(String), created: true },
  ]);
  const [{ _id }] = first.body.saved;
  expect(repeat.status).toBe(200);
  expect(repeat.body.saved).toMatchObject([{ _id, created: false }]);
  expect(create).toHaveBeenCalledTimes(1);

  const { body } = await getIncident(_id);
  expect(body.occurrenceCount).toBe(2);
});

it('saves firing Alertmanager alerts with their environment and start time', async () => {
  const startsAt = '2026-12-10T12:30:00+05:30';
  replyJson(analysis);
  const res = await postHook('alertmanager', {
    alerts: [
      {
        status: 'resolved',
        labels: { alertname: 'DiskSpace' },
        annotations: { summary: 'Disk space is back to normal' },
      },
      {
        status: 'firing',
        labels: { alertname: 'CacheDown', env: 'stage' },
        annotations: { summary: 'Cache refused the connection' },
        startsAt,
      },
    ],
  });

  expect(res.status).toBe(201);
  expect(res.body.saved).toHaveLength(1);
  expect(create).toHaveBeenCalledTimes(1);

  const { body } = await getIncident(res.body.saved[0]._id);
  expect(body.occurrences).toMatchObject([
    {
      rawLog: 'CacheDown: Cache refused the connection',
      environment: 'staging',
      occurredAt: '2026-12-10T07:00:00.000Z',
    },
  ]);
});

it('stores a nested Sentry exception with the newest frame first', async () => {
  replyJson(analysis);
  const res = await postHook('sentry', {
    data: {
      event: {
        exception: {
          values: [
            {
              type: 'ConnectionError',
              value: 'Cache refused the connection',
              stacktrace: {
                frames: [
                  { function: 'start', filename: 'app.js', lineno: 12 },
                  { function: 'connect', filename: 'cache.js', lineno: 34 },
                ],
              },
            },
          ],
        },
      },
    },
  });

  expect(res.status).toBe(201);
  const { body } = await getIncident(res.body.saved[0]._id);
  expect(body.occurrences[0].rawLog).toBe(
    [
      'ConnectionError: Cache refused the connection',
      '    at connect (cache.js:34)',
      '    at start (app.js:12)',
    ].join('\n'),
  );
});

it.each([
  [
    'an unknown kind',
    'unknown',
    { log: 'Error: cache connection refused' },
    404,
  ],
  ['a short log', 'generic', { log: 'too short' }, 400],
  ['an empty alert list', 'alertmanager', { alerts: [] }, 400],
])('rejects %s', async (_case, kind, payload, status) => {
  const res = await postHook(kind, payload);

  expect(res.status).toBe(status);
  expect(create).not.toHaveBeenCalled();
});

it('redacts secrets in the stored webhook logs', async () => {
  const prefix = 'Error: cache connection refused password=';
  const masked = prefix + '[REDACTED]';
  replyJson(analysis);
  const res = await postHook('generic', { log: prefix + 'fake-password' });

  expect(res.status).toBe(201);
  const { body } = await getIncident(res.body.saved[0]._id);
  expect(body.sampleLog).toBe(masked);
  expect(body.occurrences[0].rawLog).toBe(masked);
});
