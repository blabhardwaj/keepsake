import { Incident } from '../models/Incident.js';
import { Occurrence } from '../models/Occurrence.js';
import { missing } from '../utils/AppError.js';
import { readLog } from '../utils/fingerprint.js';
import { toView } from './incident.js';

const toEntry = (report, { log, hash }, at) => ({
  rawLog: log,
  fingerprint: hash,
  environment: report.environment,
  source: report.source,
  reportedBy: report.reportedBy,
  occurredAt: at,
});

const addOccurrence = async (id, entry, extra = {}) => {
  const occurrence = await Occurrence.create({ incident: id, ...entry });
  try {
    const incident = await Incident.findByIdAndUpdate(
      id,
      {
        $inc: { occurrenceCount: 1 },
        $max: { lastSeenAt: entry.occurredAt },
        ...extra,
      },
      { returnDocument: 'after' },
    ).lean();
    if (!incident) throw missing();
    return toView(incident);
  } catch (err) {
    await Occurrence.deleteOne({ _id: occurrence._id });
    throw err;
  }
};

export const newIncident = (analysis, read, at, event) => {
  const { title, service, errorType, severity, ...details } = analysis;
  return Incident.create({
    title,
    service,
    errorType,
    severity,
    fingerprints: [read.hash],
    signature: read.signature,
    sampleLog: read.log,
    analysis: details,
    events: [{ type: 'created', at, ...event }],
    firstSeenAt: at,
    lastSeenAt: at,
  });
};

const createIncident = async ({ analysis, reportedBy }, read, entry) => {
  const at = entry.occurredAt;
  const incident = await newIncident(analysis, read, at, { by: reportedBy });
  try {
    await Occurrence.create({ incident: incident._id, ...entry });
  } catch (err) {
    await Incident.deleteOne({ _id: incident._id });
    throw err;
  }
  return toView(incident.toObject());
};

export const saveReport = async (
  { at = new Date(), ...report },
  getAnalysis,
) => {
  const read = readLog(report.rawLog);
  const entry = toEntry(report, read, at);
  const addToKnown = async () => {
    const known = await Incident.exists({ fingerprints: read.hash });
    return known && addOccurrence(known._id, entry);
  };

  const known = await addToKnown();
  if (known) return { incident: known, created: false };
  try {
    const analysis = report.analysis ?? (await getAnalysis(read));
    const incident = await createIncident({ ...report, analysis }, read, entry);
    return { incident, created: true };
  } catch (err) {
    if (err.code !== 11000) throw err;
    const incident = await addToKnown();
    if (!incident) throw err;
    return { incident, created: false };
  }
};

export const linkReport = (id, { at = new Date(), ...report }) => {
  const read = readLog(report.rawLog);
  return addOccurrence(id, toEntry(report, read, at), {
    $addToSet: { fingerprints: read.hash },
    $push: { events: { type: 'linked', at, by: report.reportedBy } },
  });
};
