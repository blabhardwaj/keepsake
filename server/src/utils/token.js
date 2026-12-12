import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

const WEEK = 7 * 24 * 60 * 60 * 1000;
const SECRET = env.SESSION_SECRET ?? randomBytes(32).toString('hex');

const sign = (text) =>
  createHmac('sha256', SECRET).update(text).digest('base64url');

export const isSame = (a, b) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

export const makeToken = ({ _id, version }, now = Date.now()) => {
  const body = Buffer.from(
    JSON.stringify({ u: String(_id), v: version, e: now + WEEK }),
  ).toString('base64url');
  return `${body}.${sign(body)}`;
};

export const readToken = (value = '', now = Date.now()) => {
  const [body = '', mac = ''] = value.split('.');
  if (!body || !isSame(mac, sign(body))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    return data.e > now ? data : null;
  } catch {
    return null;
  }
};
