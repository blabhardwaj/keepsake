import { expect, it } from 'vitest';
import { logWords } from '../../src/utils/keywords.js';

const sample =
  '2026-12-08T09:14:22.318Z ERROR [orders-api-7d9f8c5b6d-xk2p4] requestId=4f1c9a2e7b MongoServerSelectionError: connect ECONNREFUSED 10.0.3.14:27017';

it('extracts MongoDB error keywords and skips generic words and numbers', () => {
  const words = logWords(sample + ' production status=503');

  expect(words).toContain('mongoserverselectionerror');
  expect(words).toContain('econnrefused');
  expect(words).not.toContain('error');
  expect(words).not.toContain('api');
  expect(words).not.toContain('production');
  expect(words).not.toContain('503');
  expect(words).toHaveLength(
    words.filter((word) => !/^\d+$/.test(word)).length,
  );
});

it('returns at most ten words from a longer error line', () => {
  const words = logWords(
    'Error: alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo',
  );

  expect(words).toHaveLength(10);
});
