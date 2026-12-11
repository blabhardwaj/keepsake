import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const aiLimit = rateLimit({
  windowMs: 60_000,
  limit: env.AI_RATE_LIMIT,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: () => {
    throw new AppError(
      429,
      'RATE_LIMITED',
      'Too many AI requests. Try again in a minute.',
    );
  },
});
