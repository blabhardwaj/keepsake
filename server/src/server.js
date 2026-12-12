import { app } from './app.js';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';
import { fillVectors } from './services/embed.js';

try {
  await connectDb(env.MONGODB_URI);
  app.listen(env.PORT, () => console.log(`API on port ${env.PORT}`));
  fillVectors().then(
    (count) => count && console.log(`Meaning search added ${count} incidents`),
    (err) => console.warn(`Meaning search backfill stopped: ${err.message}`),
  );
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  process.exit(1);
}
