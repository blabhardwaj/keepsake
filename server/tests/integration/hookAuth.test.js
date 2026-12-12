import { createHmac } from 'node:crypto';
import { afterEach, expect, it } from 'vitest';
import { Workspace } from '../../src/models/Workspace.js';
import { raw } from '../helpers/accounts.js';
import { create, replyJson } from '../helpers/groqMock.js';
import { analysis, api } from '../helpers/reports.js';
import { testSpace, testToken, useDb } from '../setup.js';

useDb();
afterEach(() => create.mockReset());

const alert = { log: 'Error: payment gateway timed out after 30s' };
const sentryUrl = `/api/hooks/sentry/${testSpace}`;
const sentryBody = JSON.stringify({
  message: 'TypeError: cannot read properties of undefined in checkout',
});
const signOf = (secret, body = sentryBody) =>
  createHmac('sha256', secret).update(body).digest('hex');
const sendSigned = (signature, body = sentryBody) =>
  raw()
    .post(sentryUrl)
    .set('Content-Type', 'application/json')
    .set('Sentry-Hook-Signature', signature)
    .send(body);

it('needs a webhook token', async () => {
  const none = await raw().post('/api/hooks/generic').send(alert);
  const wrong = await raw()
    .post('/api/hooks/generic')
    .set('X-Keepsake-Token', 'kh_wrong')
    .send(alert);

  for (const res of [none, wrong]) {
    expect([res.status, res.body.error.code]).toEqual([401, 'HOOK_AUTH']);
  }
  expect(create).not.toHaveBeenCalled();
});

it('takes a new token in a header or as a Bearer token and drops the old one', async () => {
  const { body } = await api.post('/api/team/hook-token').expect(200);
  const stored = await Workspace.findById(testSpace).lean();
  expect(stored.hookHash).not.toContain(body.token);

  replyJson(analysis);
  const byHeader = await raw()
    .post('/api/hooks/generic')
    .set('X-Keepsake-Token', body.token)
    .send(alert);
  const byBearer = await raw()
    .post('/api/hooks/generic')
    .set('Authorization', `Bearer ${body.token}`)
    .send(alert);
  const old = await raw()
    .post('/api/hooks/generic')
    .set('X-Keepsake-Token', testToken)
    .send(alert);

  expect(byHeader.status).toBe(201);
  expect(byBearer.status).toBe(200);
  expect(old.status).toBe(401);
  const { body: list } = await api.get('/api/incidents').expect(200);
  expect(list.items).toMatchObject([{ occurrenceCount: 2 }]);
});

it('accepts a signed Sentry alert and refuses a changed body', async () => {
  await api
    .put('/api/team/sentry')
    .send({ secret: 'client-secret' })
    .expect(200);
  const signature = signOf('client-secret');

  const changed = await sendSigned(
    signature,
    sentryBody.replace('checkout', 'cart'),
  );
  const otherKey = await sendSigned(signOf('another-secret'));
  expect(changed.status).toBe(401);
  expect(otherKey.status).toBe(401);

  replyJson(analysis);
  const res = await sendSigned(signature);
  expect(res.status).toBe(201);
  expect(res.body.saved).toMatchObject([{ created: true }]);
});

it('refuses signed alerts until a secret is saved, and after it is removed', async () => {
  expect((await sendSigned(signOf('client-secret'))).status).toBe(401);

  await api.put('/api/team/sentry').send({ secret: 'client-secret' });
  const { body } = await api.put('/api/team/sentry').send({ secret: '' });
  expect(body.hasSentrySecret).toBe(false);
  expect((await sendSigned(signOf('client-secret'))).status).toBe(401);
  expect((await raw().post('/api/hooks/sentry/nope').send({})).status).toBe(
    404,
  );
});
