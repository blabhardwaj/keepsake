import { Router } from 'express';
import { logIn, signUp } from '../controllers/account.js';
import { health, stats } from '../controllers/system.js';
import { guard, loginLimit } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginBody, signupBody } from '../validators/account.js';
import { statsQuery } from '../validators/incident.js';
import { meRoutes, teamRoutes } from './account.js';
import { hookRoutes } from './hooks.js';
import { incidentRoutes } from './incidents.js';

export const routes = Router();

routes.get('/health', health);
routes.post('/signup', loginLimit, validate({ body: signupBody }), signUp);
routes.post('/login', loginLimit, validate({ body: loginBody }), logIn);
routes.use('/hooks', hookRoutes);
routes.use(guard);
routes.use('/me/password', loginLimit);
routes.use('/me', meRoutes);
routes.use('/team', teamRoutes);
routes.get('/stats', validate({ query: statsQuery }), stats);
routes.use('/incidents', incidentRoutes);
