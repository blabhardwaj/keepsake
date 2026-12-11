import { afterEach, expect, it } from 'vitest';
import { create, failWith, replyJson, replyText } from '../helpers/groqMock.js';
import {
  api,
  incidentsUrl,
  resolveIncident,
  saveIncident,
  unknownId,
} from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();
afterEach(() => create.mockReset());

const markdown = '# Cache outage\n\nThe cache process stopped.';
const content = `${markdown}\n\nThe health check now restarts it.`;
const url = (id) => `${incidentsUrl}/${id}/postmortem`;

const saveResolved = async () => {
  const { _id } = await saveIncident();
  const res = await resolveIncident(_id);
  expect(res.status).toBe(200);
  return _id;
};

it('drafts Markdown without persisting it and saves the edited content', async () => {
  const id = await saveResolved();
  replyJson({ markdown });

  const draft = await api.post(url(id));

  expect(draft.status).toBe(200);
  expect(draft.body.markdown).toBe(markdown);
  const { generatedAt } = draft.body;
  expect(new Date(generatedAt).toISOString()).toBe(generatedAt);
  const before = await api.get(`${incidentsUrl}/${id}`);
  expect(before.status).toBe(200);
  expect(before.body.postmortem).toBeUndefined();
  expect(before.body.events.at(-1).type).toBe('resolved');

  const edit = { content, generatedAt, by: 'Alex' };
  const saved = await api.put(url(id)).send(edit);

  expect(saved.status).toBe(200);
  const { postmortem, events } = saved.body;
  expect(postmortem).toMatchObject({ content, generatedAt });
  expect(Date.parse(postmortem.editedAt)).toBeGreaterThanOrEqual(
    Date.parse(generatedAt),
  );
  expect(events.at(-1)).toMatchObject({
    type: 'postmortem_saved',
    by: 'Alex',
    at: postmortem.editedAt,
  });
  const stored = await api.get(`${incidentsUrl}/${id}`);
  expect(stored.status).toBe(200);
  expect(stored.body.postmortem).toEqual(postmortem);
  expect(stored.body.events).toEqual(events);
});

it('returns 503 when Groq is unavailable', async () => {
  const id = await saveResolved();
  failWith(503);

  const res = await api.post(url(id));

  expect(res.status).toBe(503);
  expect(res.body.error.code).toBe('AI_UNAVAILABLE');
  expect(create).toHaveBeenCalledTimes(1);
});

it('retries one invalid draft and returns 503 after a second invalid reply', async () => {
  const id = await saveResolved();
  replyText('invalid JSON');
  replyJson({ markdown: '' });

  const res = await api.post(url(id));

  expect(res.status).toBe(503);
  expect(res.body.error.code).toBe('AI_UNAVAILABLE');
  expect(create).toHaveBeenCalledTimes(2);
});

it('rejects drafting or saving a postmortem for an open incident', async () => {
  const { _id } = await saveIncident();
  const requests = [api.post(url(_id)), api.put(url(_id)).send({ content })];

  for (const res of await Promise.all(requests)) {
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('STATE_CONFLICT');
  }
  expect(create).not.toHaveBeenCalled();
});

it.each(['invalid', unknownId])('rejects a missing incident %#', async (id) => {
  const requests = [api.post(url(id)), api.put(url(id)).send({ content })];

  for (const res of await Promise.all(requests)) {
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  }
  expect(create).not.toHaveBeenCalled();
});

it.each([
  {},
  { content: ' ' },
  { content: 'x'.repeat(8001) },
  { content, generatedAt: 'yesterday' },
  { content, by: '' },
])('rejects invalid postmortem input %#', async (body) => {
  const id = await saveResolved();

  const res = await api.put(url(id)).send(body);

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_ERROR');
});
