import { Router } from 'express';
import * as incidents from '../controllers/incidents.js';
import { aiLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import * as rules from '../validators/incident.js';

const params = rules.idParam;

export const incidentRoutes = Router();

incidentRoutes
  .post(
    '/analyze',
    aiLimit,
    validate({ body: rules.analyzeBody }),
    incidents.analyzeLog,
  )
  .post('/', validate({ body: rules.saveBody }), incidents.save)
  .get('/', validate({ query: rules.listQuery }), incidents.list)
  .get('/:id', validate({ params }), incidents.get)
  .patch('/:id', validate({ params, body: rules.editBody }), incidents.edit)
  .delete('/:id', validate({ params }), incidents.remove)
  .post(
    '/:id/occurrences',
    validate({ params, body: rules.linkBody }),
    incidents.link,
  )
  .post(
    '/:id/occurrences/:occurrence/split',
    aiLimit,
    validate({ params: rules.splitParam, body: rules.splitBody }),
    incidents.split,
  )
  .patch(
    '/:id/resolve',
    validate({ params, body: rules.resolveBody }),
    incidents.resolve,
  )
  .patch(
    '/:id/reopen',
    validate({ params, body: rules.reopenBody }),
    incidents.reopen,
  )
  .post('/:id/postmortem', aiLimit, validate({ params }), incidents.draftReport)
  .put(
    '/:id/postmortem',
    validate({ params, body: rules.postmortemBody }),
    incidents.saveDraft,
  );
