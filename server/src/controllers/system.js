import { dbState } from '../config/db.js';

export const health = (req, res) => res.json({ status: 'ok', db: dbState() });
