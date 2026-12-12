import { Router } from 'express';
import { intake } from '../controllers/hooks.js';
import { aiLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { hookParam } from '../validators/hook.js';

export const hookRoutes = Router();

hookRoutes.post('/:kind', aiLimit, validate({ params: hookParam }), intake);
