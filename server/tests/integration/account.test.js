import { expect, it } from 'vitest';
import { User } from '../../src/models/User.js';
import { as, logIn, raw, signUp } from '../helpers/accounts.js';
import { analysis } from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();

const cacheReport = {
  rawLog: 'ConnectionError: cache connection refused',
  environment: 'production',
  analysis,
};

it('starts a team on signup and stores only a password hash', async () => {
  const { token, user } = await signUp('Ann@Example.com', { team: 'Payments' });

  expect(token).toEqual(expect.any(String));
  expect(user).toMatchObject({
    email: 'ann@example.com',
    name: 'Ann',
    role: 'owner',
    mustChange: false,
    workspace: { name: 'Payments' },
  });
  const stored = await User.findOne({ email: 'ann@example.com' }).lean();
  expect(stored.passHash).not.toContain('longpassword');
  expect((await as(token).get('/api/me')).body.user.email).toBe(
    'ann@example.com',
  );
});

it('rejects a taken email, a bad invite and a short password', async () => {
  await signUp('ann@example.com');
  const taken = await raw()
    .post('/api/signup')
    .send({ email: 'ANN@example.com', name: 'A', password: 'longpassword' });
  const invite = await raw().post('/api/signup').send({
    email: 'b@x.io',
    name: 'B',
    password: 'longpassword',
    invite: 'no',
  });
  const short = await raw()
    .post('/api/signup')
    .send({ email: 'c@x.io', name: 'C', password: 'short' });

  expect([taken.status, taken.body.error.code]).toEqual([409, 'EMAIL_TAKEN']);
  expect([invite.status, invite.body.error.code]).toEqual([400, 'BAD_INVITE']);
  expect(short.status).toBe(400);
});

it('gives the same answer for a wrong password and an unknown email', async () => {
  await signUp('ann@example.com');
  const wrong = await logIn('ann@example.com', 'not-the-password');
  const unknown = await logIn('nobody@example.com', 'not-the-password');

  expect(wrong.status).toBe(401);
  expect(unknown.status).toBe(401);
  expect(wrong.body.error).toEqual(unknown.body.error);
  expect((await logIn('ann@example.com')).status).toBe(200);
});

it('joins a team with its invite code and keeps teams apart', async () => {
  const ann = await signUp('ann@example.com');
  const { body: team } = await as(ann.token).get('/api/team');
  const bob = await signUp('bob@example.com', {
    invite: team.workspace.inviteCode,
  });
  const cat = await signUp('cat@example.com');
  expect(bob.user).toMatchObject({
    role: 'member',
    workspace: { _id: ann.user.workspace._id },
  });

  const saved = await as(bob.token).post('/api/incidents').send(cacheReport);
  expect(saved.status).toBe(201);
  expect(saved.body.events[0].by).toBe('bob');
  const other = await as(cat.token).post('/api/incidents').send(cacheReport);
  expect(other.status).toBe(201);
  expect(other.body._id).not.toBe(saved.body._id);

  const peek = await as(cat.token).get(`/api/incidents/${saved.body._id}`);
  expect(peek.status).toBe(404);
  expect((await as(ann.token).get('/api/incidents')).body.total).toBe(1);
  expect((await as(ann.token).get('/api/stats')).body.open).toBe(1);
});

it('lets only the owner manage the team', async () => {
  const ann = await signUp('ann@example.com');
  const { body: team } = await as(ann.token).get('/api/team');
  const bob = await signUp('bob@example.com', {
    invite: team.workspace.inviteCode,
  });

  const { body: seen } = await as(bob.token).get('/api/team');
  expect(seen.workspace.inviteCode).toBeUndefined();
  expect(seen.members.map(({ name }) => name)).toEqual(['ann', 'bob']);
  const denied = await as(bob.token).post('/api/team/invite');
  expect([denied.status, denied.body.error.code]).toEqual([403, 'OWNER_ONLY']);
  const self = await as(ann.token).delete(`/api/team/members/${ann.user._id}`);
  expect(self.status).toBe(409);

  const { body: fresh } = await as(ann.token).post('/api/team/invite');
  expect(fresh.inviteCode).not.toBe(team.workspace.inviteCode);
  const removed = await as(ann.token).delete(
    `/api/team/members/${bob.user._id}`,
  );
  expect(removed.status).toBe(204);
  expect((await as(bob.token).get('/api/me')).status).toBe(401);
});
