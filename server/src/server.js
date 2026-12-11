import { app } from './app.js';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';

try {
  await connectDb(env.MONGODB_URI);
  app.listen(env.PORT, () => console.log(`API on port ${env.PORT}`));
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  process.exit(1);
}
