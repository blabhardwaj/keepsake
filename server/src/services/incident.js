import { Incident } from '../models/Incident.js';
import { Occurrence } from '../models/Occurrence.js';
import { AppError, missing } from '../utils/AppError.js';
import { toWords } from './match.js';
import { isRecurred, recurredExpr } from './recurred.js';

const HEAVY =
  '-sampleLog -analysis -events -postmortem -signature -fingerprints';

export const toView = ({ sampleLog, ...incident }) => ({
  ...incident,
  recurred: isRecurred(incident),
});

const toFilter = ({ status, service, severity, recurred, q }) => {
  const words = toWords(q ?? '').join(' ');
  return {
    ...(status && { status }),
    ...(service && { service }),
    ...(severity && { severity }),
    ...(recurred && { $expr: recurredExpr }),
    ...(words && { $text: { $search: words } }),
  };
};

export const listIncidents = async ({ page, limit, ...query }) => {
  const filter = toFilter(query);
  const sort = filter.$text
    ? { score: { $meta: 'textScore' }, _id: 1 }
    : { lastSeenAt: -1, _id: 1 };
  const [items, total] = await Promise.all([
    Incident.find(filter)
      .select(HEAVY)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter),
  ]);
  return {
    items: items.map(toView),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
};

export const getIncident = async (id) => {
  const [incident, occurrences] = await Promise.all([
    Incident.findById(id).lean(),
    Occurrence.find({ incident: id }).sort({ occurredAt: -1 }).limit(20).lean(),
  ]);
  if (!incident) throw missing();
  return { ...toView(incident), sampleLog: incident.sampleLog, occurrences };
};

export const changeWhen = async (id, status, update) => {
  const incident = await Incident.findOneAndUpdate(
    { _id: id, status },
    update,
    {
      returnDocument: 'after',
      runValidators: true,
    },
  ).lean();
  if (incident) return toView(incident);
  if (!(await Incident.exists({ _id: id }))) throw missing();
  throw new AppError(
    409,
    'STATE_CONFLICT',
    `This only works on ${status === 'open' ? 'an open' : 'a resolved'} incident`,
  );
};

export const editIncident = async (id, fields) => {
  const incident = await Incident.findByIdAndUpdate(id, fields, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();
  if (!incident) throw missing();
  return toView(incident);
};

export const resolveIncident = (id, { at = new Date(), ...fix }) =>
  changeWhen(id, 'open', {
    $set: { status: 'resolved' },
    $push: {
      resolutions: { ...fix, resolvedAt: at },
      events: { type: 'resolved', at, by: fix.resolvedBy },
    },
  });

export const reopenIncident = (id, { at = new Date(), by, note }) =>
  changeWhen(id, 'resolved', {
    $set: { status: 'open' },
    $push: { events: { type: 'reopened', at, by, note } },
  });

export const removeIncident = async (id) => {
  if (!(await Incident.exists({ _id: id }))) throw missing();
  await Occurrence.deleteMany({ incident: id });
  await Incident.deleteOne({ _id: id });
};
