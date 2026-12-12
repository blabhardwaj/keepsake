import { afterEach, expect, it } from 'vitest';
import { create, replyJson } from '../helpers/groqMock.js';
import {
  analysis,
  api,
  incidentsUrl,
  report,
  saveIncident,
  unknownId,
} from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();
afterEach(() => create.mockReset());

const detail = (id) => api.get(`${incidentsUrl}/${id}`).expect(200);
const split = (id, occurrence, body = { by: 'Alex' }) =>
  api.post(`${incidentsUrl}/${id}/occurrences/${occurrence}/split`).send(body);

it('moves a linked fingerprint and matches the new incident on analysis', async () => {
  const parent = await saveIncident();
  const linked = { ...report, rawLog: 'TimeoutError: worker queue stalled' };
  await api
    .post(`${incidentsUrl}/${parent._id}/occurrences`)
    .send(linked)
    .expect(201);
  const { body: before } = await detail(parent._id);
  const moved = before.occurrences.find(
    ({ rawLog }) => rawLog === linked.rawLog,
  );
  expect(moved.fingerprint).not.toBe(parent.fingerprints[0]);

  replyJson(analysis);
  const { body: child } = await split(parent._id, moved._id).expect(201);
  expect(child._id).not.toBe(parent._id);
  expect(child.fingerprints).toEqual([moved.fingerprint]);

  replyJson(analysis);
  const { body: result } = await api
    .post(`${incidentsUrl}/analyze`)
    .send(linked)
    .expect(200);
  expect(result.fingerprint).toBe(moved.fingerprint);
  expect(result.matches.exact._id).toBe(child._id);

  const { body: old } = await detail(parent._id);
  const { body: current } = await detail(child._id);
  expect(old).toMatchObject({
    occurrenceCount: 1,
    fingerprints: parent.fingerprints,
  });
  expect(old.occurrences).toMatchObject([{ rawLog: report.rawLog }]);
  expect(old.events.at(-1)).toMatchObject({ type: 'split', by: 'Alex' });
  expect(current.occurrences).toMatchObject([
    { _id: moved._id, fingerprint: moved.fingerprint, rawLog: linked.rawLog },
  ]);
});

it('assigns a new hash to the split and keeps repeat reports on the parent', async () => {
  const parent = await saveIncident();
  const [shared] = parent.fingerprints;
  await api
    .post(incidentsUrl)
    .send({ ...report, reportedBy: 'Alex' })
    .expect(200);
  const { body: before } = await detail(parent._id);
  const moved = before.occurrences.find(
    ({ reportedBy }) => reportedBy === 'Alex',
  );
  expect(moved.fingerprint).toBe(shared);

  replyJson(analysis);
  const { body: child } = await split(parent._id, moved._id).expect(201);
  const [hash] = child.fingerprints;
  expect(hash).toMatch(/^[0-9a-f]{64}$/);
  expect(hash).not.toBe(shared);
  const { body: current } = await detail(child._id);
  expect(current.occurrences).toMatchObject([
    { _id: moved._id, fingerprint: hash },
  ]);

  const { body: old } = await detail(parent._id);
  expect(old).toMatchObject({ fingerprints: [shared], occurrenceCount: 1 });

  const { body: repeated } = await api
    .post(incidentsUrl)
    .send(report)
    .expect(200);
  expect(repeated).toMatchObject({
    _id: parent._id,
    fingerprints: [shared],
    occurrenceCount: 2,
  });
});

it('returns 409 when the incident has only one occurrence', async () => {
  const parent = await saveIncident();
  const { body } = await detail(parent._id);
  const res = await split(parent._id, body.occurrences[0]._id);

  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('STATE_CONFLICT');
  expect(create).not.toHaveBeenCalled();
});

it.each(['incident', 'occurrence'])(
  'returns 404 for an unknown %s ID',
  async (missing) => {
    const parent = await saveIncident();
    const { body } = await detail(parent._id);
    const id = missing === 'incident' ? unknownId : parent._id;
    const occurrence =
      missing === 'occurrence' ? unknownId : body.occurrences[0]._id;
    const res = await split(id, occurrence);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(create).not.toHaveBeenCalled();
  },
);

it('returns 400 for an empty by field', async () => {
  const parent = await saveIncident();
  await api.post(incidentsUrl).send(report).expect(200);
  const { body } = await detail(parent._id);
  const res = await split(parent._id, body.occurrences[0]._id, { by: '' });

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_ERROR');
  expect(create).not.toHaveBeenCalled();
});
