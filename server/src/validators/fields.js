import { z } from 'zod';

z.config({
  customError: ({ code, input }) =>
    code === 'invalid_type' && input === undefined ? 'Required' : undefined,
});

export const SEVERITIES = ['low', 'medium', 'high', 'critical'];

export const text = (max) => z.string().trim().min(1).max(max);

export const cut = (max) =>
  z
    .string()
    .trim()
    .min(1)
    .transform((value) => value.slice(0, max));
