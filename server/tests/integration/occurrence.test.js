import { expect, it } from 'vitest';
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

const linkedReport = {
  ...report,
  rawLog: 'TimeoutError: worker queue stalled',
  reportedBy: 'Alex',
};

const link = (id, body = linkedReport) =>
  api.post(`${incidentsUrl}/${id}/occurrences`).send(body);

it('links an occurrence, associates its fingerprint, and records the event', async () => {
  const saved = await saveIncident();

  const res = await link(saved._id);

  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ _id: saved._id, occurrenceCount: 2 });
  expect(res.body.events.at(-1)).toMatchObject({ type: 'linked', by: 'Alex' });
  const entry = await Occurrence.findOne({ reportedBy: 'Alex' }).lean();
  expect(entry.incident.toString()).toBe(saved._id);
  expect(entry.rawLog).toBe(linkedReport.rawLog);
  expect(res.body.fingerprints).toEqual([
    saved.fingerprints[0],
    entry.fingerprint,
  ]);
  const repeated = await api.post(incidentsUrl).send(linkedReport);
  expect(repeated.status).toBe(200);
  expect(repeated.body).toMatchObject({ _id: saved._id, occurrenceCount: 3 });
});

it('rejects conflicting fingerprints and removes the attempted occurrence', async () => {
  const saved = await saveIncident();
  const other = await saveIncident({ rawLog: linkedReport.rawLog });

  const res = await link(saved._id);

  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('DUPLICATE_FINGERPRINT');
  expect(await Occurrence.countDocuments({ incident: saved._id })).toBe(1);
  expect(await Occurrence.countDocuments({ incident: other._id })).toBe(1);
  expect(await Occurrence.countDocuments({ reportedBy: 'Alex' })).toBe(0);
});

it.each(['invalid', unknownId])(
  'rejects links to incident ID %s',
  async (id) => {
    const res = await link(id);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(await Occurrence.countDocuments()).toBe(0);
  },
);

it.each([
  ['', 400, 'VALIDATION_ERROR'],
  ['x'.repeat(20_001), 413, 'LOG_TOO_LARGE'],
])('rejects invalid link input %#', async (rawLog, status, code) => {
  const saved = await saveIncident();
  const res = await link(saved._id, { ...linkedReport, rawLog });

  expect(res.status).toBe(status);
  expect(res.body.error.code).toBe(code);
  expect(await Occurrence.countDocuments()).toBe(1);
});
