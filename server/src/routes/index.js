import { Router } from 'express';
import { health, login, stats } from '../controllers/system.js';
import { guard, loginLimit } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginBody, statsQuery } from '../validators/incident.js';
import { hookRoutes } from './hooks.js';
import { incidentRoutes } from './incidents.js';

export const routes = Router();

routes.get('/health', health);
routes.post('/login', loginLimit, validate({ body: loginBody }), login);
routes.use(guard);
routes.get('/stats', validate({ query: statsQuery }), stats);
routes.use('/incidents', incidentRoutes);
routes.use('/hooks', hookRoutes);
