import { Incident } from '../models/Incident.js';
import { Occurrence } from '../models/Occurrence.js';
import { missing } from '../utils/AppError.js';
import { readLog } from '../utils/fingerprint.js';
import { embed, toText } from './embed.js';
import { toView } from './incident.js';
import { findOwner } from './match.js';

const toEntry = (report, { log, hash }, at) => ({
  rawLog: log,
  fingerprint: hash,
  environment: report.environment,
  source: report.source,
  reportedBy: report.reportedBy,
  occurredAt: at,
});

const addOccurrence = async (workspace, id, entry, extra = {}) => {
  if (!(await Incident.exists({ _id: id, workspace }))) throw missing();
  const occurrence = await Occurrence.create({
    workspace,
    incident: id,
    ...entry,
  });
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

export const newIncident = async (workspace, analysis, read, at, event) => {
  const { title, service, errorType, severity, ...details } = analysis;
  const text = toText({ ...analysis, signature: read.signature });
  const embedding = await embed(text);
  return Incident.create({
    workspace,
    title,
    service,
    errorType,
    severity,
    fingerprints: [read.hash],
    ...(read.deepPrints && { deepPrints: read.deepPrints }),
    ...(embedding && { embedding }),
    signature: read.signature,
    sampleLog: read.log,
    analysis: details,
    events: [{ type: 'created', at, ...event }],
    firstSeenAt: at,
    lastSeenAt: at,
  });
};

const createIncident = async (workspace, report, read, entry) => {
  const at = entry.occurredAt;
  const incident = await newIncident(workspace, report.analysis, read, at, {
    by: report.reportedBy,
  });
  try {
    await Occurrence.create({ workspace, incident: incident._id, ...entry });
  } catch (err) {
    await Incident.deleteOne({ _id: incident._id });
    throw err;
  }
  const { embedding, ...view } = incident.toObject();
  return toView(view);
};

export const saveReport = async (
  workspace,
  { at = new Date(), ...report },
  getAnalysis,
) => {
  const read = readLog(report.rawLog);
  const entry = toEntry(report, read, at);
  const addToKnown = async () => {
    const known = await findOwner(workspace, read);
    return known && addOccurrence(workspace, known._id, entry);
  };

  const known = await addToKnown();
  if (known) return { incident: known, created: false };
  try {
    const analysis = report.analysis ?? (await getAnalysis(read));
    const incident = await createIncident(
      workspace,
      { ...report, analysis },
      read,
      entry,
    );
    return { incident, created: true };
  } catch (err) {
    if (err.code !== 11000) throw err;
    const incident = await addToKnown();
    if (!incident) throw err;
    return { incident, created: false };
  }
};

export const linkReport = (workspace, id, { at = new Date(), ...report }) => {
  const read = readLog(report.rawLog);
  return addOccurrence(workspace, id, toEntry(report, read, at), {
    $addToSet: { fingerprints: read.hash },
    $push: { events: { type: 'linked', at, by: report.reportedBy } },
  });
};
