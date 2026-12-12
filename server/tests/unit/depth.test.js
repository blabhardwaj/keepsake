import { expect, it } from 'vitest';
import { fingerprint } from '../../src/utils/fingerprint.js';

const head = [
  'Error: order lookup failed',
  '    at load (/app/a.js:1:1)',
  '    at run (/app/b.js:2:1)',
  '    at main (/app/c.js:3:1)',
];
const cart = [...head, '    at fromCart (/app/cart.js:9:9)'].join('\n');
const admin = [...head, '    at fromAdmin (/app/admin.js:9:9)'].join('\n');

it('keeps the default three-frame hash and tells deeper stacks apart', () => {
  const one = fingerprint(cart);
  const two = fingerprint(admin);

  expect(one.hash).toBe(two.hash);
  expect(one.hash).toBe(fingerprint(cart, 3).hash);
  expect(one.deep).not.toBe(two.deep);
  expect(one.deep).toMatch(/^[0-9a-f]{64}$/);
});

it('reads more frames when asked', () => {
  expect(fingerprint(cart, 4).hash).not.toBe(fingerprint(admin, 4).hash);
  expect(fingerprint(cart, 1).hash).toBe(fingerprint(admin, 1).hash);
  expect(fingerprint(cart, 4).signature.split('\n')).toHaveLength(5);
});

it('gives the same deep hash when only line numbers change', () => {
  const moved = cart.replace('cart.js:9:9', 'cart.js:40:2');

  expect(fingerprint(moved).deep).toBe(fingerprint(cart).deep);
});
