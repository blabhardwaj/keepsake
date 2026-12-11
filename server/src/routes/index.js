import { Router } from 'express';
import { health } from '../controllers/system.js';

export const routes = Router();

routes.get('/health', health);
