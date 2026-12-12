import { expect, it } from 'vitest';
import { entropy, redact } from '../../src/utils/redact.js';

const MASK = '[REDACTED]';

it.each([
  'x-custom-auth: Zk9xQ2Lm7Tp4Rw8Vb3Nc6Hd1Jf5Gs0Ka',
  'using client credential 8f14e45fceea167a5a36dedd4bea2543 for login',
  'session=a8F3kL9mQ2xR7tV4bN6cH1dJ5gS0pW3eY8',
  'leaked k3yZ9aB2cD4eF6gH8iJ0kL1mN3oP5qR7sT9uV1wX3yZ5aB7cD9eF',
  'webhook sig: q9W8e7R6t5Y4u3I2o1P0aSdFgHjKl',
  'signing with whsec_5WbX5kEWLlfzsGNjH64I8lOOqUB6e8vU',
  'connect with apiKey Ab12Cd34Ef56Gh78Ij90Kl12Mn34',
])('masks a random secret: %s', (line) => {
  expect(redact(line)).toContain(MASK);
});

it.each([
  'request 3f2504e0-4f89-11d3-9a0c-0305e82c3301 failed',
  'commit 9fceb02d0ae598e95dc970b74767f19372d61af8 deployed',
  'at Object.handleConnectionRefused (/app/node_modules/mongodb/lib/sdam/topology.js:278:31)',
  'sha256 e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  'MongoServerSelectionError: connect ECONNREFUSED 10.0.3.17:27017',
  'chunk main.4f9a2c1b8e7d6f5a.js failed to load',
  'user_profile_service_v2_handler threw at step 12',
  'trace_id=4bf92f3577b34da6a3ce929d0e0e4736 span 00f067aa0ba902b7',
])('leaves a safe line alone: %s', (line) => {
  expect(redact(line)).toBe(line);
});

it('measures entropy in bits per character', () => {
  expect(entropy('aaaa')).toBe(0);
  expect(entropy('abcd')).toBe(2);
});

it('stays fast on a long log', () => {
  const log = 'token refresh ok abcDEF123ghiJKL456mnoPQR789 '.repeat(450);
  const start = performance.now();
  redact(log.slice(0, 20000));
  redact('a'.repeat(20000));

  expect(performance.now() - start).toBeLessThan(200);
});
