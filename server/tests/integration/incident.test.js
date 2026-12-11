import { expect, it } from 'vitest';
import { Incident } from '../../src/models/Incident.js';
import { Occurrence } from '../../src/models/Occurrence.js';
import {
  api,
  incidentsUrl,
  report,
  saveIncident,
  unknownId,
} from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();

const url = (id) => `${incidentsUrl}/${id}`;

it('returns incident details and at most 20 occurrences, newest first', async () => {
  const saved = await saveIncident();
  const first = Date.parse('2026-01-01');
  await Occurrence.updateOne(
    { incident: saved._id },
    { occurredAt: new Date(first) },
  );
  const newer = Array.from({ length: 21 }, (_, index) => ({
    incident: saved._id,
    rawLog: report.rawLog,
    reportedBy: `Reporter ${index}`,
    occurredAt: new Date(first + index + 1),
  }));
  await Occurrence.insertMany(newer);

  const res = await api.get(url(saved._id));

  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ _id: saved._id, sampleLog: report.rawLog });
  expect(res.body.occurrences.map(({ reportedBy }) => reportedBy)).toEqual(
    newer
      .slice(1)
      .reverse()
      .map(({ reportedBy }) => reportedBy),
  );
});

it('edits the title, lowercase service, and severity and persists them', async () => {
  const saved = await saveIncident();
  const edit = {
    title: 'Cache restart needed',
    service: 'EDGE',
    severity: 'low',
  };
  const fields = { ...edit, service: 'edge' };

  const res = await api.patch(url(saved._id)).send(edit);

  expect(res.status).toBe(200);
  expect(res.body).toMatchObject(fields);
  const found = await api.get(url(saved._id));
  expect(found.status).toBe(200);
  expect(found.body).toMatchObject(fields);
});

it.each([{}, { reportedBy: 'Sam' }, { severity: 'urgent' }])(
  'rejects an invalid incident patch %j',
  async (body) => {
    const saved = await saveIncident();
    const res = await api.patch(url(saved._id)).send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const stored = await Incident.findById(saved._id).lean();
    expect(stored.severity).toBe(saved.severity);
  },
);

it('deletes the incident and its occurrences and preserves unrelated records', async () => {
  const saved = await saveIncident();
  const other = await saveIncident({ rawLog: 'TimeoutError: worker stalled' });
  const repeated = await api.post(incidentsUrl).send(report);
  expect(repeated.status).toBe(200);

  const res = await api.delete(url(saved._id));

  expect(res.status).toBe(204);
  expect(res.text).toBe('');
  expect(await Incident.findById(saved._id)).toBeNull();
  expect(await Occurrence.countDocuments({ incident: saved._id })).toBe(0);
  expect(await Incident.findById(other._id)).not.toBeNull();
  expect(await Occurrence.countDocuments({ incident: other._id })).toBe(1);
  const repeatedDelete = await api.delete(url(saved._id));
  expect(repeatedDelete.status).toBe(404);
});

it.each(['invalid', unknownId])(
  'returns 404 for incident ID %s',
  async (id) => {
    const responses = await Promise.all([
      api.get(url(id)),
      api.patch(url(id)).send({ title: 'New title' }),
      api.delete(url(id)),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    }
  },
);
