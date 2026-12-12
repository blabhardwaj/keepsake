import mongoose from 'mongoose';

const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

export const connectDb = async (uri) => {
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 10,
  });
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.syncIndexes()),
  );
};

export const closeDb = () => mongoose.disconnect();

export const dbState = () => STATES[mongoose.connection.readyState];
