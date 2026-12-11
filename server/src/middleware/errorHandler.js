import { ZodError } from 'zod';
import { AppError, missing } from '../utils/AppError.js';

const TOO_LONG = 'The log is over 20,000 characters';

const fromZod = ({ issues }) => {
  const details = issues.map(({ path, message }) => ({
    path: path.join('.'),
    message,
  }));
  const isTooLong = issues.some(
    ({ code, path }) => code === 'too_big' && path[0] === 'rawLog',
  );
  if (isTooLong) return new AppError(413, 'LOG_TOO_LARGE', TOO_LONG, details);

  const [{ path, message }] = details;
  const text =
    message === 'Required' ? `${path} is required` : `${path}: ${message}`;
  return new AppError(400, 'VALIDATION_ERROR', text, details);
};

const toAppError = (err) => {
  if (err instanceof AppError) return err;
  if (err instanceof ZodError) return fromZod(err);
  if (err.name === 'CastError') return missing();
  if (err.code === 11000) {
    return new AppError(
      409,
      'DUPLICATE_FINGERPRINT',
      'This error already belongs to another incident',
    );
  }
  if (err.type === 'entity.too.large') {
    return new AppError(413, 'LOG_TOO_LARGE', TOO_LONG);
  }
  if (err.status >= 400 && err.status < 500) {
    return new AppError(err.status, 'BAD_REQUEST', 'The request is malformed');
  }
  console.error(err);
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const { status, code, message, details } = toAppError(err);
  res.status(status).json({ error: { code, message, details } });
};
