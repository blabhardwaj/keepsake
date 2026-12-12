import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { isPassword, makeToken } from '../utils/token.js';

export const logIn = (password) => {
  if (!env.APP_PASSWORD) return { token: null, open: true };
  if (!isPassword(env.APP_PASSWORD, password)) {
    throw new AppError(401, 'WRONG_PASSWORD', 'That password is not right');
  }
  return { token: makeToken(env.APP_PASSWORD), open: false };
};
