import { dbState } from '../config/db.js';
import { logIn } from '../services/auth.js';
import { getStats } from '../services/stats.js';

export const health = (req, res) => res.json({ status: 'ok', db: dbState() });

export const login = ({ valid: { body } }, res) =>
  res.json(logIn(body.password));

export const stats = async ({ valid: { query } }, res) =>
  res.json(await getStats(query.days));
