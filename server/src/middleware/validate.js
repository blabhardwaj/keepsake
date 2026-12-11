import { missing } from '../utils/AppError.js';

export const validate = (schemas) => (req, res, next) => {
  if (schemas.params && !schemas.params.safeParse(req.params).success) {
    throw missing();
  }
  req.valid = {
    params: req.params,
    body: schemas.body?.parse(req.body ?? {}),
    query: schemas.query?.parse(req.query),
  };
  next();
};
