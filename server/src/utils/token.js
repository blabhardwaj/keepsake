import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const WEEK = 7 * 24 * 60 * 60 * 1000;

const digest = (text) => createHash('sha256').update(text).digest();

const isSame = (a, b) => timingSafeEqual(digest(a), digest(b));

const sign = (password, text) =>
  createHmac('sha256', `keepsake:${password}`).update(text).digest('base64url');

export const makeToken = (password, now = Date.now()) => {
  const expires = String(now + WEEK);
  return `${expires}.${sign(password, expires)}`;
};

export const isAllowed = (password, value, now = Date.now()) => {
  if (isSame(value, password)) return true;
  const [expires, mac = ''] = value.split('.');
  return Number(expires) > now && isSame(mac, sign(password, expires));
};

export const isPassword = (password, value) => isSame(value, password);
