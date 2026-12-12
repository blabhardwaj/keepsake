import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, beforeEach, inject } from 'vitest';
import { closeDb, connectDb } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Workspace } from '../src/models/Workspace.js';
import { sha256 } from '../src/utils/password.js';
import { makeToken } from '../src/utils/token.js';

export const testSpace = new mongoose.Types.ObjectId(
  '64b000000000000000000001',
);
export const testUser = {
  _id: new mongoose.Types.ObjectId('64b000000000000000000002'),
  email: 'sam@example.com',
  name: 'Sam',
  passHash: 'unused',
  workspace: testSpace,
  role: 'owner',
  version: 0,
};
export const testToken = makeToken(testUser);

export const addTestUser = async () => {
  await Workspace.create({
    _id: testSpace,
    name: 'Test team',
    inviteCode: 'test-invite',
    hookHash: sha256(testToken),
  });
  await User.create(testUser);
};

export const useDb = () => {
  beforeAll(async () => {
    const name = `test-${randomUUID()}`;
    await connectDb(inject('mongoUri').replace(/\/?(\?|$)/, `/${name}$1`));
  });

  beforeEach(addTestUser);

  afterEach(async () => {
    const models = Object.values(mongoose.models);
    await Promise.all(models.map((model) => model.deleteMany({})));
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await closeDb();
  });
};
