import { dbState } from '../config/db.js';
import { getStats } from '../services/stats.js';

export const health = (req, res) => res.json({ status: 'ok', db: dbState() });

export const stats = async ({ user, valid: { query } }, res) =>
  res.json(await getStats(user.workspace._id, query.days));
