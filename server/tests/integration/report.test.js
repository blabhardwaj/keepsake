import { afterEach, expect, it, vi } from 'vitest';
import { Incident } from '../../src/models/Incident.js';
import { Occurrence } from '../../src/models/Occurrence.js';
import { api, incidentsUrl, report, saveIncident } from '../helpers/reports.js';
import { useDb } from '../setup.js';

useDb();
afterEach(() => vi.restoreAllMocks());

const submit = (body = report) => api.post(incidentsUrl).send(body);

it('creates an incident and adds later reports to the same incident', async () => {
  const created = await saveIncident();
  const repeated = await submit({ ...report, reportedBy: 'Alex' });

  expect(created).toMatchObject({ status: 'open', occurrenceCount: 1 });
  expect(repeated.status).toBe(200);
  expect(repeated.body).toMatchObject({ _id: created._id, occurrenceCount: 2 });
  expect(await Incident.countDocuments()).toBe(1);
  const occurrences = await Occurrence.find({ incident: created._id }).lean();
  expect(occurrences).toHaveLength(2);
  expect(occurrences.map(({ reportedBy }) => reportedBy).sort()).toEqual([
    'Alex',
    'Sam',
  ]);
});

it('deduplicates concurrent identical reports and keeps both occurrences', async () => {
  const responses = await Promise.all([submit(), submit()]);

  expect(responses.map(({ status }) => status).sort()).toEqual([200, 201]);
  const [first, second] = responses;
  expect(first.body._id).toBe(second.body._id);
  expect(await Incident.countDocuments()).toBe(1);
  const saved = await Incident.findById(first.body._id).lean();
  expect(saved.occurrenceCount).toBe(2);
  expect(await Occurrence.countDocuments({ incident: saved._id })).toBe(2);
});

it.each([
  { ...report, reportedBy: '' },
  { ...report, analysis: { ...report.analysis, service: '' } },
])('rejects an invalid report %#', async (body) => {
  const res = await submit(body);

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_ERROR');
  expect(await Incident.countDocuments()).toBe(0);
  expect(await Occurrence.countDocuments()).toBe(0);
});

it('rejects an oversized report before saving anything', async () => {
  const res = await submit({ ...report, rawLog: 'x'.repeat(20_001) });

  expect(res.status).toBe(413);
  expect(res.body.error.code).toBe('LOG_TOO_LARGE');
  expect(await Incident.countDocuments()).toBe(0);
  expect(await Occurrence.countDocuments()).toBe(0);
});

it('returns a conflict when duplicate-key recovery finds no incident', async () => {
  const duplicate = Object.assign(new Error('duplicate key'), { code: 11000 });
  vi.spyOn(Incident, 'create').mockRejectedValueOnce(duplicate);

  const res = await submit();

  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('DUPLICATE_FINGERPRINT');
  expect(await Incident.countDocuments()).toBe(0);
  expect(await Occurrence.countDocuments()).toBe(0);
});

it('cleans up the attempted occurrence when a known incident disappears', async () => {
  const saved = await saveIncident();
  const original = Incident.findByIdAndUpdate;
  vi.spyOn(Incident, 'findByIdAndUpdate').mockImplementationOnce(
    function (id, update, options) {
      const query = original.call(this, id, update, options);
      vi.spyOn(query, 'exec').mockImplementationOnce(async () => {
        await Incident.deleteOne({ _id: id });
        return null;
      });
      return query;
    },
  );

  const res = await submit({ ...report, reportedBy: 'Alex' });

  expect(res.status).toBe(404);
  expect(await Incident.findById(saved._id)).toBeNull();
  expect(await Occurrence.countDocuments({ reportedBy: 'Alex' })).toBe(0);
  expect(await Occurrence.countDocuments({ reportedBy: 'Sam' })).toBe(1);
});
