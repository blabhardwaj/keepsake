import { afterEach, expect, it, vi } from 'vitest';
import { create, replyJson } from '../helpers/groqMock.js';
import {
  analysis,
  api,
  firstFix,
  incidentsUrl,
  report,
  resolveIncident,
  saveIncident,
  unknownId,
} from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();
afterEach(() => {
  create.mockReset();
  vi.useRealTimers();
});

const reopen = (id, body = {}) =>
  api.patch(`${incidentsUrl}/${id}/reopen`).send(body);

const secondFix = {
  rootCause: 'Cache health check did not restart the process',
  fixSteps: ['Repair the cache health check'],
  resolvedBy: 'Alex',
};

it('finds a recurrence after the first fix and preserves both fixes', async () => {
  const now = Date.now();
  vi.setSystemTime(now);
  const { _id } = await saveIncident();
  const fixed = await resolveIncident(_id);
  expect(fixed.status).toBe(200);
  expect(fixed.body).toMatchObject({ status: 'resolved', recurred: false });
  expect(fixed.body.resolutions).toMatchObject([firstFix]);
  const event = fixed.body.events.at(-1);
  expect(event).toMatchObject({ type: 'resolved', by: 'Sam' });

  vi.setSystemTime(now + 1000);
  const repeated = await api.post(incidentsUrl).send(report);
  expect(repeated.status).toBe(200);
  expect(repeated.body).toMatchObject({
    _id,
    recurred: true,
    occurrenceCount: 2,
  });

  replyJson(analysis);
  const match = await api.post(`${incidentsUrl}/analyze`).send(report);
  expect(match.status).toBe(200);
  expect(match.body.matches.exact).toMatchObject({
    _id,
    recurred: true,
    resolution: firstFix,
  });

  const note = { by: 'Alex', note: 'The same error returned' };
  const opened = await reopen(_id, note);
  expect(opened.status).toBe(200);
  expect(opened.body).toMatchObject({ status: 'open', recurred: true });
  expect(opened.body.resolutions).toEqual(fixed.body.resolutions);
  const reopenEvent = opened.body.events.at(-1);
  expect(reopenEvent).toMatchObject({ type: 'reopened', ...note });

  vi.setSystemTime(now + 2000);
  const fixedAgain = await resolveIncident(_id, secondFix);
  expect(fixedAgain.status).toBe(200);
  const stored = await api.get(`${incidentsUrl}/${_id}`);
  expect(stored.status).toBe(200);
  expect(stored.body).toMatchObject({ status: 'resolved', recurred: false });
  expect(stored.body.resolutions).toMatchObject([firstFix, secondFix]);
});

it('accepts an empty reopen request and rejects invalid state transitions', async () => {
  const { _id } = await saveIncident();
  const alreadyOpen = await reopen(_id);
  expect(alreadyOpen.status).toBe(409);
  expect(alreadyOpen.body.error.code).toBe('STATE_CONFLICT');

  const fixed = await resolveIncident(_id);
  expect(fixed.status).toBe(200);
  const alreadyFixed = await resolveIncident(_id);
  expect(alreadyFixed.status).toBe(409);
  expect(alreadyFixed.body.error.code).toBe('STATE_CONFLICT');

  const opened = await reopen(_id);
  expect(opened.status).toBe(200);
  expect(opened.body.status).toBe('open');
  expect(opened.body.resolutions).toEqual(fixed.body.resolutions);
  expect(opened.body.events.at(-1).type).toBe('reopened');
});

it.each([{}, { ...firstFix, fixSteps: [] }, { ...firstFix, rootCause: ' ' }])(
  'rejects invalid resolution input %#',
  async (body) => {
    const { _id } = await saveIncident();
    const res = await resolveIncident(_id, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  },
);

it.each([{ by: '' }, { note: 'x'.repeat(501) }])(
  'rejects invalid reopen input %#',
  async (body) => {
    const { _id } = await saveIncident();
    const fixed = await resolveIncident(_id);
    expect(fixed.status).toBe(200);

    const res = await reopen(_id, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  },
);

it.each(['invalid', unknownId])('rejects a missing incident %#', async (id) => {
  const responses = await Promise.all([resolveIncident(id), reopen(id)]);

  for (const res of responses) {
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  }
});
