import { createHmac } from 'node:crypto';
import { findHookSpace, findSpace } from '../services/team.js';
import { AppError } from '../utils/AppError.js';
import { isSame } from '../utils/token.js';
import { bearer } from './auth.js';

const refused = () =>
  new AppError(401, 'HOOK_AUTH', 'Send the workspace webhook token');

export const hookToken = async (req, res, next) => {
  const token = bearer(req) ?? req.get('x-keepsake-token');
  const workspace = token && (await findHookSpace(token));
  if (!workspace) throw refused();
  req.space = workspace._id;
  next();
};

const signOf = (secret, body) =>
  createHmac('sha256', secret).update(body).digest('hex');

export const sentrySigned = async (req, res, next) => {
  const workspace = await findSpace(req.params.workspace);
  const given = req.get('sentry-hook-signature') ?? '';
  const secret = workspace?.sentrySecret;
  if (!secret || !req.rawBody || !isSame(given, signOf(secret, req.rawBody))) {
    throw new AppError(401, 'HOOK_AUTH', 'The Sentry signature does not match');
  }
  req.space = workspace._id;
  next();
};
