import { expect, it } from 'vitest';
import { as, logIn, raw, signUp } from '../helpers/accounts.js';
import { useDb } from '../setup.js';

useDb();

const joinTeam = async () => {
  const ann = await signUp('ann@example.com');
  const { body } = await as(ann.token).get('/api/team');
  const bob = await signUp('bob@example.com', {
    invite: body.workspace.inviteCode,
  });
  return { ann, bob };
};

it('forces a password change after an owner reset', async () => {
  const { ann, bob } = await joinTeam();
  const reset = await as(ann.token).post(
    `/api/team/members/${bob.user._id}/reset`,
  );
  const { password } = reset.body;

  expect(password).toEqual(expect.any(String));
  expect((await as(bob.token).get('/api/me')).status).toBe(401);
  expect((await logIn('bob@example.com')).status).toBe(401);

  const login = await logIn('bob@example.com', password);
  expect(login.body.user.mustChange).toBe(true);
  const blocked = await as(login.body.token).get('/api/incidents');
  expect([blocked.status, blocked.body.error.code]).toEqual([
    403,
    'PASSWORD_CHANGE',
  ]);
  expect((await as(login.body.token).get('/api/me')).status).toBe(200);

  const changed = await as(login.body.token)
    .put('/api/me/password')
    .send({ current: password, next: 'bobsnewpassword' });
  expect(changed.status).toBe(200);
  expect(changed.body.user.mustChange).toBe(false);
  expect((await as(changed.body.token).get('/api/incidents')).status).toBe(200);
  expect((await as(login.body.token).get('/api/me')).status).toBe(401);
  expect((await logIn('bob@example.com', 'bobsnewpassword')).status).toBe(200);
});

it('needs the current password to change it', async () => {
  const { token } = await signUp('ann@example.com');
  const res = await as(token)
    .put('/api/me/password')
    .send({ current: 'wrong-password', next: 'anothergoodone' });

  expect([res.status, res.body.error.code]).toEqual([400, 'WRONG_PASSWORD']);
  expect((await logIn('ann@example.com')).status).toBe(200);
});

it.each(['', 'Bearer', 'Bearer nope', 'Bearer a.b', 'Basic abc'])(
  'rejects the authorization header %j',
  async (header) => {
    const res = await raw().get('/api/incidents').set('Authorization', header);

    expect([res.status, res.body.error.code]).toEqual([401, 'AUTH_REQUIRED']);
  },
);

it('rejects a tampered token and keeps health public', async () => {
  const { token } = await signUp('ann@example.com');
  const [body, mac] = token.split('.');
  const forged = `${body.slice(0, -2)}xx.${mac}`;

  expect((await as(forged).get('/api/me')).status).toBe(401);
  expect((await raw().get('/api/health')).status).toBe(200);
});
