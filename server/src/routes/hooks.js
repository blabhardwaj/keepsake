import { Router } from 'express';
import { intake } from '../controllers/hooks.js';
import { hookToken, sentrySigned } from '../middleware/hookAuth.js';
import { aiLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { hookParam, signedParam } from '../validators/hook.js';

export const hookRoutes = Router();

hookRoutes
  .post(
    '/sentry/:workspace',
    aiLimit,
    validate({ params: signedParam }),
    sentrySigned,
    intake,
  )
  .post('/:kind', aiLimit, validate({ params: hookParam }), hookToken, intake);
