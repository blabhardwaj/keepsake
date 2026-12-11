import request from 'supertest';
import { expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { useDb } from '../setup.js';

useDb();

it('reports a connected database', async () => {
  const res = await request(app).get('/api/health');

  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: 'ok', db: 'connected' });
});
