import { expect, it } from 'vitest';
import { Incident } from '../../src/models/Incident.js';
import { Occurrence } from '../../src/models/Occurrence.js';
import { api } from '../helpers/reports.js';
import { testSpace, useDb } from '../setup.js';

useDb();

it('defaults to 14 days and counts stored incidents and occurrences', async () => {
  const occurredAt = new Date(Date.now() - 86_400_000);
  const incident = await Incident.create({
    workspace: testSpace,
    title: 'Cache offline',
    service: 'cache',
    fingerprints: ['cache-offline'],
    firstSeenAt: occurredAt,
    lastSeenAt: occurredAt,
  });
  await Occurrence.create({
    workspace: testSpace,
    incident: incident.id,
    rawLog: 'Cache connection failed',
    reportedBy: 'Sam',
    occurredAt,
  });

  const res = await api.get('/api/stats');

  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({
    open: 1,
    resolved: 0,
    occurrences: 1,
    services: [{ service: 'cache', count: 1 }],
  });
  expect(res.body.daily).toHaveLength(14);
  expect(res.body.daily.at(-2)).toEqual({
    date: occurredAt.toISOString().slice(0, 10),
    count: 1,
  });
});

it.each([1, 14, 30, 90])('accepts a %i-day window', async (days) => {
  const res = await api.get('/api/stats').query({ days });

  expect(res.status).toBe(200);
  expect(res.body.daily).toHaveLength(days);
  expect(res.body.daily.every(({ count }) => count === 0)).toBe(true);
});

it.each([0, 91, 1.5, 'invalid'])('rejects a days value of %s', async (days) => {
  const res = await api.get('/api/stats').query({ days });

  expect(res.status).toBe(400);
});
