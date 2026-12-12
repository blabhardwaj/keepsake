import { vi } from 'vitest';

const SIZE = 64;

const toVector = (text) => {
  const vector = new Array(SIZE).fill(0);
  for (const word of text.toLowerCase().match(/[a-z]{3,}/g) ?? []) {
    let code = 0;
    for (const char of word) code = (code * 31 + char.charCodeAt(0)) % SIZE;
    vector[code] += 1;
  }
  const size = Math.hypot(...vector) || 1;
  return vector.map((value) => value / size);
};

export const run = vi.fn(async (text) => ({ data: toVector(text) }));

export const pipeline = vi.fn(async () => run);
