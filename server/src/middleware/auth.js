import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { whoIs } from '../services/account.js';
import { AppError } from '../utils/AppError.js';

const OPEN_PATHS = ['/me', '/me/password'];

export const bearer = (req) => {
  const [scheme, value] = (req.get('authorization') ?? '').split(' ');
  return scheme?.toLowerCase() === 'bearer' ? value : undefined;
};

export const guard = async (req, res, next) => {
  const user = await whoIs(bearer(req));
  if (!user) throw new AppError(401, 'AUTH_REQUIRED', 'Log in to continue');
  if (user.mustChange && !OPEN_PATHS.includes(req.path)) {
    throw new AppError(403, 'PASSWORD_CHANGE', 'Choose a new password first');
  }
  req.user = user;
  next();
};

export const ownerOnly = (req, res, next) => {
  if (req.user.role !== 'owner') {
    throw new AppError(
      403,
      'OWNER_ONLY',
      'Only the workspace owner can do this',
    );
  }
  next();
};

export const loginLimit = rateLimit({
  windowMs: 60_000,
  limit: env.LOGIN_RATE_LIMIT,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: () => {
    throw new AppError(429, 'RATE_LIMITED', 'Too many tries. Wait a minute.');
  },
});
