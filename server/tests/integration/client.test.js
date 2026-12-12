import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { expect, it, vi } from 'vitest';

const root = mkdtempSync(join(tmpdir(), 'keepsake-dist-'));
mkdirSync(join(root, 'assets'));
writeFileSync(
  join(root, 'index.html'),
  '<!doctype html><title>keepsake</title>',
);
writeFileSync(join(root, 'assets', 'app-1a2b.js'), 'console.log(1)');

vi.mock('../../src/config/env.js', async (importOriginal) => {
  const { env } = await importOriginal();
  return { env: { ...env, CLIENT_DIST: root } };
});

const { app } = await import('../../src/app.js');

it('serves the app shell for page routes', async () => {
  const res = await request(app).get('/incidents/abc').expect(200);

  expect(res.text).toContain('<title>keepsake</title>');
});

it('serves hashed assets with a long cache', async () => {
  const res = await request(app).get('/assets/app-1a2b.js').expect(200);

  expect(res.headers['cache-control']).toContain('immutable');
});

it('keeps unknown API paths as JSON errors', async () => {
  const res = await request(app).get('/api/nope');

  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('AUTH_REQUIRED');
});
