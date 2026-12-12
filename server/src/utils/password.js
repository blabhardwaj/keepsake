import { createHash, randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { isSame } from './token.js';

const derive = promisify(scrypt);
const FAKE = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

export const hashPassword = async (password) => {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64);
  return `${salt}:${key.toString('hex')}`;
};

export const checkPassword = async (password, stored = FAKE) => {
  const [salt, key] = stored.split(':');
  const found = await derive(password, salt, 64);
  return isSame(found.toString('hex'), key) && stored !== FAKE;
};

export const randomCode = (size = 9) => randomBytes(size).toString('base64url');

export const sha256 = (text) => createHash('sha256').update(text).digest('hex');
