import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { closeDb, connectDb } from '../src/config/db.js';

export const useDb = () => {
  let mongo;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDb(mongo.getUri());
  });

  afterEach(async () => {
    const models = Object.values(mongoose.models);
    await Promise.all(models.map((model) => model.deleteMany({})));
  });

  afterAll(async () => {
    await closeDb();
    await mongo?.stop();
  });
};
