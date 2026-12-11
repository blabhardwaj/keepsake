import { performance } from 'node:perf_hooks';
import { expect, it } from 'vitest';
import { redact } from '../../src/utils/redact.js';

it.each([
  ['password=hunter2 status=500', 'password=[REDACTED] status=500'],
  [
    String.raw`{"API_KEY": "two \"words\"", "status": 500}`,
    '{"API_KEY": [REDACTED], "status": 500}',
  ],
  ["private-key='two words'; retry=1", 'private-key=[REDACTED]; retry=1'],
  [
    'mongodb://user:fake-password@db.example.test/keepsake',
    'mongodb://[REDACTED]@db.example.test/keepsake',
  ],
  ['Authorization: Basic dXNlcjpmYWtl', 'Authorization: Basic [REDACTED]'],
  ['Authorization: Bearer demo.token', 'Authorization: Bearer [REDACTED]'],
  ['jwt eyJhbGciOiJub25lIn0.eyJzdWIiOiJ0ZXN0In0.fake', 'jwt [REDACTED]'],
  ['aws AKIA0000000000000000', 'aws [REDACTED]'],
  ['groq gsk_0000000000000000', 'groq [REDACTED]'],
  [
    'before -----BEGIN PRIVATE KEY-----\nfake\n-----END PRIVATE KEY----- after',
    'before [REDACTED] after',
  ],
  ['before -----BEGIN RSA PRIVATE KEY-----\nfake', 'before [REDACTED]'],
])('redacts %s', (input, expected) => {
  expect(redact(input)).toBe(expected);
});

it('redacts a password and bearer token on the same line', () => {
  const line =
    'Error 500 password=hunter2 Authorization: Bearer demo.token request_id=req-1234';
  const result = redact(line);

  expect(result).toBe(
    'Error 500 password=[REDACTED] Authorization: Bearer [REDACTED] request_id=req-1234',
  );
  expect(redact(result)).toBe(result);
});

it('preserves ordinary error text', () => {
  const line = 'Error 500 connecting to 192.0.2.10:27017';

  expect(redact(line)).toBe(line);
});

it('returns an empty string for empty input', () => {
  expect(redact('')).toBe('');
});

it('redacts a 20,000-character line in under one second', () => {
  const secret = ' password=fake';
  const prefix = 'x'.repeat(20_000 - secret.length);
  const start = performance.now();
  const result = redact(prefix + secret);
  const duration = performance.now() - start;

  expect(result).toBe(prefix + ' password=[REDACTED]');
  expect(duration).toBeLessThan(1_000);
});
