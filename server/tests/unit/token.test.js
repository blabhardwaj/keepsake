import { expect, it } from 'vitest';
import { checkPassword, hashPassword } from '../../src/utils/password.js';
import { makeToken, readToken } from '../../src/utils/token.js';

const user = { _id: '64b000000000000000000009', version: 2 };

it('reads back a token it made and refuses a changed one', () => {
  const token = makeToken(user, 1000);
  const [body, mac] = token.split('.');

  expect(readToken(token, 2000)).toMatchObject({ u: user._id, v: 2 });
  expect(readToken(`${body}x.${mac}`, 2000)).toBeNull();
  expect(readToken(`${body}.${mac.slice(1)}`, 2000)).toBeNull();
  expect(readToken('', 2000)).toBeNull();
});

it('refuses a token after a week', () => {
  const week = 7 * 24 * 60 * 60 * 1000;
  const token = makeToken(user, 0);

  expect(readToken(token, week - 1)).not.toBeNull();
  expect(readToken(token, week)).toBeNull();
});

it('salts each password hash and checks it', async () => {
  const one = await hashPassword('longpassword');
  const two = await hashPassword('longpassword');

  expect(one).not.toBe(two);
  expect(await checkPassword('longpassword', one)).toBe(true);
  expect(await checkPassword('longpassworD', one)).toBe(false);
  expect(await checkPassword('longpassword', undefined)).toBe(false);
});
