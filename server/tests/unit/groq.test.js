import { afterEach, expect, it } from 'vitest';
import { analyze } from '../../src/services/groq.js';
import { create, failWith, replyJson, replyText } from '../helpers/groqMock.js';

const input = {
  log: 'ConnectionError: cache connection refused',
  environment: 'production',
  source: 'manual',
};

afterEach(() => create.mockReset());

it('returns analysis when the retry supplies valid JSON', async () => {
  const reply = {
    title: 'Cache connection refused',
    service: 'cache',
    errorType: 'ConnectionError',
    severity: 'high',
    summary: 'The cache refused the connection.',
    likelyCauses: ['Cache process stopped'],
    suggestedChecks: ['Check the cache process'],
    keywords: ['cache', 'connection', 'refused'],
  };
  replyText('invalid JSON');
  replyJson(reply);

  const result = await analyze(input);

  expect(result).toEqual({ ...reply, aiStatus: 'ok', model: 'test-model' });
  expect(create).toHaveBeenCalledTimes(2);
});

it('returns fallback after two invalid JSON replies', async () => {
  replyText('invalid JSON');
  replyText('still invalid JSON');

  const result = await analyze(input);

  expect(result.aiStatus).toBe('fallback');
  expect(create).toHaveBeenCalledTimes(2);
});

it('returns fallback without retrying a Groq 429', async () => {
  failWith(429);

  const result = await analyze(input);

  expect(result.aiStatus).toBe('fallback');
  expect(create).toHaveBeenCalledTimes(1);
});
