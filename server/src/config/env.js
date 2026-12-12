import { existsSync } from 'node:fs';
import { z } from 'zod';

const file = new URL('../../.env', import.meta.url);
if (existsSync(file)) process.loadEnvFile(file);

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//),
  GROQ_API_KEY: z.string().min(1),
  GROQ_MODEL: z.string().min(1),
  CLIENT_ORIGIN: z.url(),
  PORT: z.coerce.number().int().positive().default(5000),
  AI_RATE_LIMIT: z.coerce.number().int().positive().default(20),
  LOGIN_RATE_LIMIT: z.coerce.number().int().positive().default(10),
  SESSION_SECRET: z
    .string()
    .optional()
    .transform((value) => value || undefined)
    .pipe(z.string().min(32).optional()),
  FINGERPRINT_FRAMES: z.coerce.number().int().min(1).max(10).default(3),
  EMBEDDINGS: z.enum(['on', 'off']).default('on'),
  CLIENT_DIST: z.string().min(1).optional(),
});

const result = schema.safeParse(process.env);

if (!result.success) {
  const names = result.error.issues.map((issue) => issue.path[0]).join(', ');
  console.error(`Missing or invalid in server/.env: ${names}`);
  console.error('Copy server/.env.example to server/.env and fill it in.');
  process.exit(1);
}

export const env = result.data;
