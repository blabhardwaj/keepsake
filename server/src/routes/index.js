import { Router } from 'express';
import { health, stats } from '../controllers/system.js';
import { validate } from '../middleware/validate.js';
import { statsQuery } from '../validators/incident.js';
import { hookRoutes } from './hooks.js';
import { incidentRoutes } from './incidents.js';

export const routes = Router();

routes.get('/health', health);
routes.get('/stats', validate({ query: statsQuery }), stats);
routes.use('/incidents', incidentRoutes);
routes.use('/hooks', hookRoutes);
