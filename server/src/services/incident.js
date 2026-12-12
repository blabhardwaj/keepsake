import { Incident } from '../models/Incident.js';
import { Occurrence } from '../models/Occurrence.js';
import { AppError, missing } from '../utils/AppError.js';
import { toWords } from './match.js';
import { isRecurred, recurredExpr } from './recurred.js';

const HEAVY =
  '-sampleLog -analysis -events -postmortem -signature -fingerprints';
const WORD_CHAR = String.raw`[\p{L}\p{N}_]`;
const SEARCH_FIELDS = ['title', 'signature', 'analysis.keywords'];

const escapeRegex = (term) => term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');

const literalFilter = (term) => {
  const last = escapeRegex([...term].at(-1));
  const pattern = `(?<!${WORD_CHAR})${escapeRegex(term)}(?!${WORD_CHAR}|${last})`;
  return {
    $or: SEARCH_FIELDS.map((field) => ({
      [field]: { $regex: pattern, $options: 'i' },
    })),
  };
};

export const toView = ({ sampleLog, vector, ...incident }) => ({
  ...incident,
  recurred: isRecurred(incident),
});

const toFilter = (
  { workspace, status, service, severity, recurred },
  words,
  literals,
) => ({
  workspace,
  ...(status && { status }),
  ...(service && { service }),
  ...(severity && { severity }),
  ...(recurred && { $expr: recurredExpr }),
  ...(words && { $text: { $search: words } }),
  ...(literals.length && { $and: literals.map(literalFilter) }),
});

export const listIncidents = async (workspace, { page, limit, ...query }) => {
  const q = query.q ?? '';
  const words = toWords(q).join(' ');
  const literals = [...new Set(q.toLowerCase().split(/\s+/u))].filter(
    (term) => /[\p{L}\p{N}]/u.test(term) && !toWords(term).length,
  );
  if (q && !words && !literals.length) {
    return { items: [], total: 0, page, pages: 1 };
  }

  const filter = toFilter({ ...query, workspace }, words, literals);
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

export const getIncident = async (workspace, id) => {
  const [incident, occurrences] = await Promise.all([
    Incident.findOne({ _id: id, workspace }).lean(),
    Occurrence.find({ incident: id }).sort({ occurredAt: -1 }).limit(20).lean(),
  ]);
  if (!incident) throw missing();
  return { ...toView(incident), sampleLog: incident.sampleLog, occurrences };
};

export const changeWhen = async (workspace, id, status, update) => {
  const incident = await Incident.findOneAndUpdate(
    { _id: id, workspace, status },
    update,
    {
      returnDocument: 'after',
      runValidators: true,
    },
  ).lean();
  if (incident) return toView(incident);
  if (!(await Incident.exists({ _id: id, workspace }))) throw missing();
  throw new AppError(
    409,
    'STATE_CONFLICT',
    `This only works on ${status === 'open' ? 'an open' : 'a resolved'} incident`,
  );
};

export const editIncident = async (workspace, id, fields) => {
  const filter = { _id: id, workspace };
  const incident = await Incident.findOneAndUpdate(filter, fields, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();
  if (!incident) throw missing();
  return toView(incident);
};

export const resolveIncident = (workspace, id, { at = new Date(), ...fix }) =>
  changeWhen(workspace, id, 'open', {
    $set: { status: 'resolved' },
    $push: {
      resolutions: { ...fix, resolvedAt: at },
      events: { type: 'resolved', at, by: fix.resolvedBy },
    },
  });

export const reopenIncident = (workspace, id, { at = new Date(), by, note }) =>
  changeWhen(workspace, id, 'resolved', {
    $set: { status: 'open' },
    $push: { events: { type: 'reopened', at, by, note } },
  });

export const removeIncident = async (workspace, id) => {
  if (!(await Incident.exists({ _id: id, workspace }))) throw missing();
  await Occurrence.deleteMany({ incident: id });
  await Incident.deleteOne({ _id: id });
};
