import { z } from 'zod';
import { MAX_LOG } from '../utils/fingerprint.js';
import { SEVERITIES, text } from './fields.js';

const severity = z.enum(SEVERITIES);
const service = text(80).transform((value) => value.toLowerCase());
const list = (max, size) => z.array(text(size)).max(max).default([]);

const logFields = {
  rawLog: z
    .string()
    .trim()
    .min(20, 'Paste at least 20 characters')
    .max(MAX_LOG),
  environment: z.enum(['production', 'staging', 'development']),
  source: text(60).default('manual'),
};

const report = { ...logFields, reportedBy: text(80) };

const objectId = z.string().regex(/^[0-9a-f]{24}$/i);

export const idParam = z.object({ id: objectId });

export const splitParam = z.object({ id: objectId, occurrence: objectId });

export const splitBody = z.object({ by: text(80).optional() });

export const analyzeBody = z.object(logFields);

export const linkBody = z.object(report);

export const saveBody = z.object({
  ...report,
  analysis: z.object({
    title: text(120),
    service,
    errorType: z.string().trim().max(80).default(''),
    severity: severity.default('medium'),
    summary: z.string().trim().max(600).default(''),
    likelyCauses: list(5, 300),
    suggestedChecks: list(5, 300),
    keywords: list(10, 40),
    aiStatus: z.enum(['ok', 'fallback']).default('fallback'),
    model: z.string().max(100).optional(),
  }),
});

export const listQuery = z.object({
  status: z.enum(['open', 'resolved']).optional(),
  service: service.optional(),
  severity: severity.optional(),
  recurred: z.literal('true').optional(),
  q: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const editBody = z
  .object({
    title: text(120).optional(),
    service: service.optional(),
    severity: severity.optional(),
  })
  .refine((body) => Object.values(body).some(Boolean), {
    message: 'Send at least one of title, service or severity',
    path: ['title'],
  });

export const resolveBody = z.object({
  rootCause: text(2000),
  fixSteps: z.array(text(500)).min(1, 'Add at least one fix step').max(20),
  resolvedBy: text(80),
});

export const reopenBody = z.object({
  by: text(80).optional(),
  note: text(500).optional(),
});

export const postmortemBody = z.object({
  content: text(8000),
  generatedAt: z.iso.datetime().optional(),
  by: text(80).optional(),
});

export const loginBody = z.object({ password: z.string().min(1).max(200) });

export const statsQuery = z.object({
  days: z.coerce.number().int().min(1).max(90).default(14),
});
