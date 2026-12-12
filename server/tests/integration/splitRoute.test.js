import { afterEach, expect, it } from 'vitest';
import { create, replyJson } from '../helpers/groqMock.js';
import { analysis, api, incidentsUrl, report } from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();
afterEach(() => create.mockReset());

const head = [
  'Error: order lookup failed',
  '    at load (/app/a.js:1:1)',
  '    at run (/app/b.js:2:1)',
  '    at main (/app/c.js:3:1)',
];
const cart = [...head, '    at fromCart (/app/cart.js:9:9)'].join('\n');
const admin = [...head, '    at fromAdmin (/app/admin.js:9:9)'].join('\n');
const send = (rawLog) => api.post(incidentsUrl).send({ ...report, rawLog });
const detail = (id) => api.get(`${incidentsUrl}/${id}`).expect(200);
const splitOut = (id, occurrence) =>
  api.post(`${incidentsUrl}/${id}/occurrences/${occurrence}/split`).send({});

it('sends new reports of a split error to the new incident', async () => {
  const { body: parent } = await send(cart).expect(201);
  await send(admin).expect(200);
  const { body } = await detail(parent._id);
  const moved = body.occurrences.find(({ rawLog }) => rawLog === admin);

  replyJson(analysis);
  const { body: child } = await splitOut(parent._id, moved._id).expect(201);

  const { body: again } = await send(admin).expect(200);
  const { body: old } = await send(cart).expect(200);
  expect(again).toMatchObject({ _id: child._id, occurrenceCount: 2 });
  expect(old).toMatchObject({ _id: parent._id, occurrenceCount: 2 });

  replyJson(analysis);
  const { body: result } = await api
    .post(`${incidentsUrl}/analyze`)
    .send({ rawLog: admin, environment: 'production' })
    .expect(200);
  expect(result.matches.exact._id).toBe(child._id);
  expect(result.matches.similar.map(({ _id }) => _id)).not.toContain(child._id);
});

it('keeps reports on the parent when the stacks are identical', async () => {
  const { body: parent } = await send(cart).expect(201);
  await send(cart).expect(200);
  const { body } = await detail(parent._id);

  replyJson(analysis);
  const { body: child } = await splitOut(
    parent._id,
    body.occurrences[0]._id,
  ).expect(201);

  const { body: again } = await send(cart).expect(200);
  expect(again._id).toBe(parent._id);
  expect(again._id).not.toBe(child._id);
});
