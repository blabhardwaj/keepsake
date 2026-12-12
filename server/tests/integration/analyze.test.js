import { afterEach, expect, it } from 'vitest';
import { Incident } from '../../src/models/Incident.js';
import { Occurrence } from '../../src/models/Occurrence.js';
import { create, failWith, replyJson, replyText } from '../helpers/groqMock.js';
import {
  analysis,
  api,
  incidentsUrl,
  report,
  saveIncident,
} from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();
afterEach(() => create.mockReset());

const analyze = (body) => api.post(`${incidentsUrl}/analyze`).send(body);

it('returns AI analysis without creating any records', async () => {
  replyJson(analysis);

  const res = await analyze(report);

  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({
    fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
    analysis: { ...analysis, aiStatus: 'ok', model: 'test-model' },
    matches: { exact: null, similar: [] },
  });
  expect(await Incident.countDocuments()).toBe(0);
  expect(await Occurrence.countDocuments()).toBe(0);
});

it('returns an exact match without recording an occurrence', async () => {
  const saved = await saveIncident();
  replyJson(analysis);

  const res = await analyze(report);

  expect(res.status).toBe(200);
  expect(res.body.matches.exact).toMatchObject({
    _id: saved._id,
    occurrenceCount: 1,
    recurred: false,
    resolution: null,
  });
  expect(res.body.matches.similar).toEqual([]);
  expect(await Incident.countDocuments()).toBe(1);
  expect(await Occurrence.countDocuments()).toBe(1);
});

it('returns a similar match and the matched terms', async () => {
  const saved = await saveIncident();
  replyJson(analysis);

  const res = await analyze({
    ...report,
    rawLog: 'ConnectionError: cache connection refused during warmup',
  });

  expect(res.status).toBe(200);
  expect(res.body.matches.exact).toBeNull();
  expect(res.body.matches.similar).toMatchObject([
    { _id: saved._id, matchedTerms: analysis.keywords },
  ]);
  expect(await Incident.countDocuments()).toBe(1);
  expect(await Occurrence.countDocuments()).toBe(1);
});

it('uses a fallback when Groq is unavailable', async () => {
  failWith(503);

  const res = await analyze(report);

  expect(res.status).toBe(200);
  expect(res.body.analysis).toMatchObject({
    title: report.rawLog,
    aiStatus: 'fallback',
    keywords: ['connectionerror', 'cache', 'connection', 'refused'],
  });
  expect(create).toHaveBeenCalledTimes(1);
});

it('retries invalid replies once and then uses a fallback', async () => {
  replyText('invalid JSON');
  replyJson({ title: 'Incomplete reply' });

  const res = await analyze(report);

  expect(res.status).toBe(200);
  expect(res.body.analysis.aiStatus).toBe('fallback');
  expect(create).toHaveBeenCalledTimes(2);
});

it.each([
  { environment: 'production' },
  { ...report, rawLog: 'too short' },
  { ...report, environment: 'invalid' },
])('rejects an invalid analysis request %#', async (body) => {
  const res = await analyze(body);

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_ERROR');
  expect(create).not.toHaveBeenCalled();
});

it('rejects a log longer than 20,000 characters after trimming', async () => {
  const res = await analyze({ ...report, rawLog: ` ${'x'.repeat(20_001)} ` });

  expect(res.status).toBe(413);
  expect(res.body.error.code).toBe('LOG_TOO_LARGE');
  expect(create).not.toHaveBeenCalled();
});
