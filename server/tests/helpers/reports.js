import request from 'supertest';
import { expect } from 'vitest';
import { app } from '../../src/app.js';
import { testToken } from '../setup.js';

const authed = (method) => (url) =>
  request(app)[method](url).set('Authorization', `Bearer ${testToken}`);

export const api = {
  get: authed('get'),
  post: authed('post'),
  put: authed('put'),
  patch: authed('patch'),
  delete: authed('delete'),
};
export const incidentsUrl = '/api/incidents';
export const unknownId = '000000000000000000000000';

export const analysis = {
  title: 'Cache connection refused',
  service: 'cache',
  errorType: 'ConnectionError',
  severity: 'high',
  summary: 'The cache refused the connection.',
  likelyCauses: ['Cache process stopped'],
  suggestedChecks: ['Check the cache process'],
  keywords: ['cache', 'connection', 'refused'],
};

export const report = {
  rawLog: 'ConnectionError: cache connection refused',
  environment: 'production',
  source: 'manual',
  reportedBy: 'Sam',
  analysis,
};

export const saveIncident = async (fields) => {
  const res = await api.post(incidentsUrl).send({ ...report, ...fields });

  expect(res.status).toBe(201);
  return res.body;
};

export const firstFix = {
  rootCause: 'Cache process stopped',
  fixSteps: ['Restart the cache process'],
  resolvedBy: 'Sam',
};

export const resolveIncident = (id, body = firstFix) =>
  api.patch(`${incidentsUrl}/${id}/resolve`).send(body);
