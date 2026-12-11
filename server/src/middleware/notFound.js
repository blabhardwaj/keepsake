import { missing } from '../utils/AppError.js';

export const notFound = () => {
  throw missing('Route');
};
