import { z } from 'zod';
import { cut, SEVERITIES } from './fields.js';

const list = (min, max, size) =>
  z
    .array(cut(size))
    .min(min)
    .transform((items) => items.slice(0, max));

const lower = (value) => value.toLowerCase();

export const analysisReply = z.object({
  title: cut(120),
  service: cut(80).transform(lower),
  errorType: cut(80),
  severity: z.string().trim().toLowerCase().pipe(z.enum(SEVERITIES)),
  summary: cut(600),
  likelyCauses: list(1, 5, 300),
  suggestedChecks: list(1, 5, 300),
  keywords: list(3, 10, 40).transform((items) => items.map(lower)),
});

export const postmortemReply = z.object({
  markdown: z.string().trim().min(1).max(8000),
});
