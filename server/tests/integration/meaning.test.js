import { afterEach, expect, it, vi } from 'vitest';
import { Incident } from '../../src/models/Incident.js';
import { fillVectors } from '../../src/services/embed.js';
import { run } from '../helpers/embedMock.js';
import { create, replyJson } from '../helpers/groqMock.js';
import { api, incidentsUrl, saveIncident } from '../helpers/reports.js';
import { testSpace, useDb } from '../setup.js';

vi.mock('../../src/config/env.js', async (importOriginal) => {
  const { env } = await importOriginal();
  return { env: { ...env, EMBEDDINGS: 'on' } };
});

useDb();
afterEach(() => create.mockReset());

const stored = {
  rawLog: 'WorkerError: worker stalled on queue orders',
  analysis: {
    title: 'Worker stalled',
    service: 'queue',
    summary: 'Jobs pile up behind a frozen consumer thread',
    keywords: ['worker', 'stalled'],
  },
};

const reworded = {
  title: 'Frozen consumer thread',
  service: 'queue',
  errorType: 'QueueError',
  severity: 'high',
  summary: 'Jobs pile up while the consumer thread is frozen',
  likelyCauses: ['A consumer thread is blocked'],
  suggestedChecks: ['Take a thread dump'],
  keywords: ['frozen', 'consumer', 'thread'],
};

const analyze = (rawLog) =>
  api
    .post(`${incidentsUrl}/analyze`)
    .send({ rawLog, environment: 'production' });

it('stores an embedding and finds a reworded error by meaning', async () => {
  const { _id } = await saveIncident(stored);
  const saved = await Incident.findById(_id).select('+vector').lean();
  expect(saved.vector.length()).toBe(64 * 4);

  replyJson(reworded);
  const { body } = await analyze('QueueError: frozen consumer thread').expect(
    200,
  );

  expect(body.matches.exact).toBeNull();
  expect(body.matches.similar).toMatchObject([
    { _id, sense: expect.any(Number) },
  ]);
  expect(body.matches.similar[0].sense).toBeGreaterThanOrEqual(0.5);
});

it('falls back to keywords when the model fails', async () => {
  const { _id } = await saveIncident(stored);
  run.mockRejectedValueOnce(new Error('model missing'));

  replyJson({ ...reworded, keywords: ['worker', 'stalled', 'queue'] });
  const { body } = await analyze('QueueError: frozen consumer thread').expect(
    200,
  );

  expect(body.matches.similar).toMatchObject([{ _id }]);
  expect(body.matches.similar[0].sense).toBeUndefined();
  expect(body.matches.similar[0].matchedTerms).toContain('worker');
});

it('leaves out unrelated incidents and the exact match', async () => {
  const { _id } = await saveIncident(stored);

  replyJson({
    ...reworded,
    title: 'Invoice total wrong',
    summary: 'Rounding in tax',
    keywords: ['invoice'],
  });
  const other = await analyze(
    'ValueError: invoice total rounding mismatch',
  ).expect(200);
  replyJson(stored.analysis);
  const same = await analyze(stored.rawLog).expect(200);

  expect(other.body.matches.similar).toEqual([]);
  expect(same.body.matches.exact._id).toBe(_id);
  expect(same.body.matches.similar).toEqual([]);
});

it('fills vectors for incidents saved without one', async () => {
  const { _id } = await saveIncident(stored);
  await Incident.updateOne({ _id }, { $unset: { vector: 1 } });
  await Incident.create({
    workspace: testSpace,
    title: 'Old incident',
    service: 'queue',
    fingerprints: ['old'],
    firstSeenAt: new Date(),
    lastSeenAt: new Date(),
  });

  expect(await fillVectors()).toBe(2);
  expect(await Incident.countDocuments({ vector: { $exists: false } })).toBe(0);
  expect(await fillVectors()).toBe(0);

  replyJson(reworded);
  const { body } = await analyze('QueueError: frozen consumer thread').expect(
    200,
  );
  expect(body.matches.similar[0]).toMatchObject({
    _id,
    sense: expect.any(Number),
  });
});
