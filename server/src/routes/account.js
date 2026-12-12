import { Router } from 'express';
import * as account from '../controllers/account.js';
import { ownerOnly } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as rules from '../validators/account.js';

const params = rules.memberParam;

export const meRoutes = Router();

meRoutes
  .get('/', account.me)
  .put('/password', validate({ body: rules.passwordBody }), account.password);

export const teamRoutes = Router();

teamRoutes
  .get('/', account.getTeam)
  .use(ownerOnly)
  .post('/members/:id/reset', validate({ params }), account.reset)
  .delete('/members/:id', validate({ params }), account.remove)
  .post('/invite', account.invite)
  .post('/hook-token', account.hookToken)
  .put('/sentry', validate({ body: rules.sentryBody }), account.sentry);
