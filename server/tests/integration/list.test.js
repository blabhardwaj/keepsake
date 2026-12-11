import { beforeEach, expect, it } from 'vitest';
import { Incident } from '../../src/models/Incident.js';
import {
  analysis,
  api,
  incidentsUrl,
  saveIncident,
} from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();

let cache;
let worker;

beforeEach(async () => {
  cache = await saveIncident();
  worker = await saveIncident({
    rawLog: 'TimeoutError: worker queue stalled',
    analysis: { title: 'Worker queue stalled', service: 'worker' },
  });
  await Incident.findByIdAndUpdate(cache._id, {
    status: 'resolved',
    firstSeenAt: new Date('2026-01-01'),
    lastSeenAt: new Date('2026-01-03'),
    resolutions: [
      {
        rootCause: 'Cache stopped',
        fixSteps: ['Restart cache'],
        resolvedBy: 'Sam',
        resolvedAt: new Date('2026-01-02'),
      },
    ],
  });
  await Incident.findByIdAndUpdate(worker._id, {
    firstSeenAt: new Date('2026-01-02'),
    lastSeenAt: new Date('2026-01-02'),
  });
});

it.each([
  { status: 'resolved' },
  { service: 'CACHE' },
  { severity: 'high' },
  { recurred: 'true' },
  { q: 'refused' },
])('filters incidents by %j', async (query) => {
  const res = await api.get(incidentsUrl).query(query);

  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({
    items: [{ _id: cache._id, title: analysis.title, recurred: true }],
    total: 1,
    page: 1,
    pages: 1,
  });
});

it('returns an empty page when no incident matches', async () => {
  const res = await api.get(incidentsUrl).query({ service: 'missing' });

  expect(res.status).toBe(200);
  expect(res.body).toEqual({ items: [], total: 0, page: 1, pages: 1 });
});

it('returns no incidents when a nonempty query has no searchable terms', async () => {
  for (const q of ['!!!', '🧪']) {
    const res = await api.get(incidentsUrl).query({ q });
    expect(res.status, q).toBe(200);
    expect(res.body, q).toEqual({ items: [], total: 0, page: 1, pages: 1 });
  }

  const blank = await api.get(incidentsUrl).query({ q: '   ' });
  expect(blank.status).toBe(200);
  expect(blank.body.total).toBe(2);
});

it('finds C++ in the title, signature or keywords', async () => {
  const title = await saveIncident({
    rawLog: 'Error: compiler refused input',
    analysis: { title: 'C++ compiler refused input', service: 'build' },
  });
  const signature = await saveIncident({
    rawLog: 'Error: C++ linker failed',
    analysis: { title: 'Linker failed', service: 'build' },
  });
  const keywords = await saveIncident({
    rawLog: 'Error: toolchain missing',
    analysis: {
      title: 'Toolchain missing',
      service: 'build',
      keywords: ['c++'],
    },
  });
  await saveIncident({
    rawLog: 'Error: C compiler failed',
    analysis: { title: 'C compiler failed', service: 'build' },
  });

  const res = await api.get(incidentsUrl).query({ q: 'c++', service: 'build' });
  expect(res.status).toBe(200);
  expect(res.body.items.map((item) => item._id).sort()).toEqual(
    [title._id, signature._id, keywords._id].sort(),
  );
  expect(res.body.total).toBe(3);

  const mixed = await api.get(incidentsUrl).query({ q: 'C++ refused' });
  expect(mixed.status).toBe(200);
  expect(mixed.body.items.map((item) => item._id)).toEqual([title._id]);
});

it('finds C# as a case-insensitive literal in mixed and standalone searches', async () => {
  await Incident.findByIdAndUpdate(worker._id, { title: 'C# cache stalled' });
  for (const q of ['c#', 'C# cache']) {
    const res = await api.get(incidentsUrl).query({ q });
    expect(res.status, q).toBe(200);
    expect(
      res.body.items.map((item) => item._id),
      q,
    ).toEqual([worker._id]);
  }
});

it('paginates by most recent occurrence and preserves the total', async () => {
  const first = await api.get(incidentsUrl).query({ limit: 1 });
  const second = await api.get(incidentsUrl).query({ limit: 1, page: 2 });

  expect(first.status).toBe(200);
  expect(first.body).toMatchObject({
    items: [{ _id: cache._id }],
    total: 2,
    page: 1,
    pages: 2,
  });
  expect(second.status).toBe(200);
  expect(second.body).toMatchObject({
    items: [{ _id: worker._id }],
    total: 2,
    page: 2,
    pages: 2,
  });
});

it.each([{ recurred: 'false' }, { page: 0 }, { limit: 101 }])(
  'rejects invalid list query %j',
  async (query) => {
    const res = await api.get(incidentsUrl).query(query);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  },
);
