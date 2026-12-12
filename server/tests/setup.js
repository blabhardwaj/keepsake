import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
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
  let mongo;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDb(mongo.getUri());
  });

  beforeEach(addTestUser);

  afterEach(async () => {
    const models = Object.values(mongoose.models);
    await Promise.all(models.map((model) => model.deleteMany({})));
  });

  afterAll(async () => {
    await closeDb();
    await mongo?.stop();
  });
};
