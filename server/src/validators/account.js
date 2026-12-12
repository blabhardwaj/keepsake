import { z } from 'zod';
import { text } from './fields.js';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email())
  .pipe(z.string().max(200));
const password = z.string().min(8, 'Use at least 8 characters').max(200);

export const objectId = z.string().regex(/^[0-9a-f]{24}$/i);

export const signupBody = z.object({
  email,
  name: text(80),
  password,
  invite: text(60).optional(),
  team: text(80).optional(),
});

export const loginBody = z.object({
  email,
  password: z.string().min(1).max(200),
});

export const passwordBody = z.object({
  current: z.string().min(1).max(200),
  next: password,
});

export const memberParam = z.object({ id: objectId });

export const sentryBody = z.object({
  secret: z.string().trim().max(200).default(''),
});
