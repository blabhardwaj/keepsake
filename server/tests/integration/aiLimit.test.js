import { expect, it, vi } from 'vitest';
import { create } from '../helpers/groqMock.js';
import { api, incidentsUrl, unknownId } from '../helpers/reports.js';
import { useDb } from '../setup.js';

vi.mock('../../src/config/env.js', async (importOriginal) => {
  const { env } = await importOriginal();
  return { env: { ...env, AI_RATE_LIMIT: 1 } };
});

useDb();

it('shares the AI request limit between analysis and postmortem drafts', async () => {
  const invalid = await api.post(`${incidentsUrl}/analyze`).send({});
  expect(invalid.status).toBe(400);

  const draft = await api.post(`${incidentsUrl}/${unknownId}/postmortem`);
  expect(draft.status).toBe(429);
  expect(draft.body.error.code).toBe('RATE_LIMITED');

  const analyze = await api.post(`${incidentsUrl}/analyze`).send({});
  expect(analyze.status).toBe(429);
  expect(analyze.body.error.code).toBe('RATE_LIMITED');
  expect(create).not.toHaveBeenCalled();
});
