import { z } from 'zod';
import { objectId } from './account.js';
import { text } from './fields.js';

const ENVS = ['production', 'staging', 'development'];
const words = z.record(z.string(), z.string()).default({});

export const hookParam = z.object({
  kind: z.enum(['generic', 'alertmanager', 'sentry']),
});

export const signedParam = z.object({ workspace: objectId });

export const genericHook = z.object({
  log: z.string().trim().min(20, 'Send at least 20 characters'),
  environment: z.enum(ENVS).default('production'),
  source: text(60).default('webhook'),
  reportedBy: text(80).default('webhook'),
});

export const alertHook = z.object({
  alerts: z
    .array(
      z.object({
        status: z.string().default('firing'),
        labels: words,
        annotations: words,
        startsAt: z.iso.datetime({ offset: true }).optional(),
      }),
    )
    .min(1)
    .max(50),
});

const frame = z.object({
  filename: z.string().optional(),
  function: z.string().optional(),
  lineno: z.number().optional(),
});

const event = z.object({
  title: z.string().optional(),
  message: z.string().optional(),
  environment: z.string().optional(),
  exception: z
    .object({
      values: z.array(
        z.object({
          type: z.string().optional(),
          value: z.string().optional(),
          stacktrace: z.object({ frames: z.array(frame) }).nullish(),
        }),
      ),
    })
    .nullish(),
});

export const sentryHook = z.object({
  message: z.string().optional(),
  event: event.optional(),
  data: z.object({ event: event.optional() }).optional(),
});
