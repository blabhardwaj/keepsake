import request from 'supertest';
import { expect } from 'vitest';
import { app } from '../../src/app.js';

export const raw = () => request(app);

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

export const signUp = async (email, extra = {}) => {
  const res = await raw()
    .post('/api/signup')
    .send({
      email,
      name: email.split('@')[0],
      password: 'longpassword',
      ...extra,
    });
  expect(res.status).toBe(201);
  return res.body;
};

export const logIn = (email, password = 'longpassword') =>
  raw().post('/api/login').send({ email, password });

export const as = (token) => ({
  get: (url) => raw().get(url).set(bearer(token)),
  post: (url) => raw().post(url).set(bearer(token)),
  put: (url) => raw().put(url).set(bearer(token)),
  delete: (url) => raw().delete(url).set(bearer(token)),
});
