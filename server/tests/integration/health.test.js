import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { app } from '../../src/app.js';
import { useDb } from '../setup.js';

describe('connected database', () => {
  useDb();

  it('reports a connected database', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'connected' });
  });
});

it('reports a disconnected database with HTTP 200', async () => {
  const res = await request(app).get('/api/health');

  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: 'ok', db: 'disconnected' });
});

it.each([
  [2, 'connecting'],
  [3, 'disconnecting'],
])('reports a database in state %i as %s', async (state, db) => {
  const readyState = vi.spyOn(mongoose.connection, 'readyState', 'get');
  readyState.mockReturnValue(state);

  try {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db });
  } finally {
    readyState.mockRestore();
  }
});
