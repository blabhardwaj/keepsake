import { createHash } from 'node:crypto';
import { Incident } from '../models/Incident.js';
import { Occurrence } from '../models/Occurrence.js';
import { AppError, missing } from '../utils/AppError.js';
import { fingerprint, readLog } from '../utils/fingerprint.js';
import { analyze } from './groq.js';
import { toView } from './incident.js';
import { newIncident } from './report.js';

const LONE =
  'This is the only occurrence, so there is nothing to split it from';

const ownHash = (occurrence) =>
  createHash('sha256').update(`split:${occurrence._id}`).digest('hex');

const MAX_SCAN = 1000;

const pickHash = async (parent, occurrence, hash) => {
  const where = { workspace: parent.workspace, fingerprints: hash };
  const owner = await Incident.findOne(where).lean();
  const isParent = owner?._id.equals(parent._id);
  const shared =
    isParent &&
    (parent.fingerprints.length < 2 ||
      (await Occurrence.exists({
        incident: parent._id,
        fingerprint: hash,
        _id: { $ne: occurrence._id },
      })));
  if (!owner) return { hash, move: false };
  if (isParent && !shared) return { hash, move: true };
  return { hash: ownHash(occurrence), move: false };
};

const recount = async (incident) => {
  const [found] = await Occurrence.aggregate([
    { $match: { incident } },
    {
      $group: {
        _id: null,
        occurrenceCount: { $sum: 1 },
        firstSeenAt: { $min: '$occurredAt' },
        lastSeenAt: { $max: '$occurredAt' },
      },
    },
  ]);
  const { _id, ...counts } = found;
  return counts;
};

const isDeepShared = async (parent, occurrence, deep) => {
  const others = await Occurrence.find({
    incident: parent._id,
    _id: { $ne: occurrence._id },
  })
    .select('rawLog')
    .limit(MAX_SCAN)
    .lean();
  return others.some(({ rawLog }) => fingerprint(rawLog).deep === deep);
};

const planHashes = async (parent, found, read) => {
  const { hash, move } = await pickHash(parent, found, read.hash);
  const shared = move || (await isDeepShared(parent, found, read.deep));
  return { hash, move, deepPrints: shared ? undefined : [read.deep] };
};

const findPair = async (workspace, { id, occurrence }) => {
  const [parent, found, count] = await Promise.all([
    Incident.findOne({ _id: id, workspace }).lean(),
    Occurrence.findOne({ _id: occurrence, incident: id }).lean(),
    Occurrence.countDocuments({ incident: id }),
  ]);
  if (!parent) throw missing();
  if (!found) throw missing('Occurrence');
  if (count < 2) throw new AppError(409, 'STATE_CONFLICT', LONE);
  return { parent, found };
};

export const splitOccurrence = async (
  workspace,
  params,
  { by, at = new Date() },
) => {
  const { parent, found } = await findPair(workspace, params);
  const read = readLog(found.rawLog);
  const { hash, move, deepPrints } = await planHashes(parent, found, read);
  const analysis = await analyze({ ...found, log: read.log });
  const where = { _id: parent._id };
  if (move) await Incident.updateOne(where, { $pull: { fingerprints: hash } });
  const event = { at, by, note: `Split from "${parent.title}"` };
  let created;
  try {
    created = await newIncident(
      workspace,
      analysis,
      { ...read, hash, deepPrints },
      found.occurredAt,
      event,
    );
  } catch (err) {
    if (move)
      await Incident.updateOne(where, { $push: { fingerprints: hash } });
    throw err;
  }
  await Occurrence.updateOne(
    { _id: found._id },
    { incident: created._id, fingerprint: hash },
  );
  const note = `Moved to "${created.title}"`;
  await Incident.updateOne(where, {
    $set: await recount(parent._id),
    $push: { events: { type: 'split', at, by, note } },
  });
  const { embedding, ...view } = created.toObject();
  return toView(view);
};
