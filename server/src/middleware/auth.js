import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { isAllowed } from '../utils/token.js';

const locked = () =>
  new AppError(401, 'AUTH_REQUIRED', 'Enter the team password to continue');

export const guard = (req, res, next) => {
  if (!env.APP_PASSWORD) return next();
  const [scheme, value] = (req.get('authorization') ?? '').split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !value) throw locked();
  if (!isAllowed(env.APP_PASSWORD, value)) throw locked();
  next();
};

export const loginLimit = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: () => {
    throw new AppError(429, 'RATE_LIMITED', 'Too many tries. Wait a minute.');
  },
});
