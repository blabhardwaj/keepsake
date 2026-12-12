import { Incident } from '../models/Incident.js';
import { logWords } from '../utils/keywords.js';
import { cosine, embed, fromBytes, toText } from './embed.js';
import { isRecurred } from './recurred.js';

const MIN_SCORE = 3;
const MIN_SENSE = 0.5;
const MAX_SIMILAR = 3;
const MAX_SCAN = 500;

export const toWords = (text) => [
  ...new Set(
    text
      .toLowerCase()
      .split(/[^\p{L}\p{N}_]+/u)
      .filter((word) => word.length > 1),
  ),
];

const isSameWord = (a, b) =>
  a === b ||
  (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a)));

const matchedTerms = (terms, { title, signature, analysis }) => {
  const words = toWords(
    [title, signature, ...(analysis?.keywords ?? [])].join(' '),
  );
  return terms.filter((term) => words.some((word) => isSameWord(term, word)));
};

const lastFix = (incident) => incident.resolutions?.at(-1) ?? null;

export const findOwner = async (workspace, { hash, deep }) =>
  (deep && (await Incident.exists({ workspace, deepPrints: deep }))) ||
  Incident.exists({ workspace, fingerprints: hash });

const findExact = async (workspace, read) => {
  const owner = await findOwner(workspace, read);
  if (!owner) return null;
  const found = await Incident.findById(owner._id)
    .select(
      'title service severity status occurrenceCount lastSeenAt resolutions',
    )
    .lean();
  const { resolutions, ...incident } = found;
  return {
    ...incident,
    recurred: isRecurred(found),
    resolution: lastFix(found),
  };
};

const toSimilar = (terms) => (incident) => ({
  _id: incident._id,
  title: incident.title,
  service: incident.service,
  severity: incident.severity,
  status: incident.status,
  recurred: isRecurred(incident),
  occurrenceCount: incident.occurrenceCount,
  score: incident.score ?? 0,
  sense: incident.sense,
  matchedTerms: matchedTerms(terms, incident),
  lastFix: lastFix(incident),
});

const byWords = async (workspace, terms, hash) => {
  if (!terms.length) return [];
  const score = { $meta: 'textScore' };
  const found = await Incident.find(
    {
      workspace,
      $text: { $search: terms.join(' ') },
      fingerprints: { $ne: hash },
    },
    { score },
  )
    .sort({ score })
    .limit(MAX_SIMILAR)
    .lean();
  return found.filter((incident) => incident.score >= MIN_SCORE);
};

const bySense = async (workspace, vector, hash) => {
  if (!vector) return [];
  const stored = await Incident.find({
    workspace,
    fingerprints: { $ne: hash },
    vector: { $exists: true },
  })
    .select('vector')
    .sort({ lastSeenAt: -1 })
    .limit(MAX_SCAN)
    .lean();
  const best = stored
    .map(({ _id, vector: bytes }) => ({
      _id,
      sense: Math.round(cosine(vector, fromBytes(bytes)) * 100) / 100,
    }))
    .filter(({ sense }) => sense >= MIN_SENSE)
    .sort((a, b) => b.sense - a.sense)
    .slice(0, MAX_SIMILAR);
  const found = await Incident.find({ _id: best.map(({ _id }) => _id) }).lean();
  const byId = new Map(
    found.map((incident) => [String(incident._id), incident]),
  );
  return best.map(({ _id, sense }) => ({ ...byId.get(String(_id)), sense }));
};

const merge = (words, senses) => {
  const sense = new Map(senses.map((item) => [String(item._id), item.sense]));
  const seen = new Set(words.map((item) => String(item._id)));
  const both = words.map((item) => ({
    ...item,
    sense: sense.get(String(item._id)),
  }));
  const extra = senses.filter((item) => !seen.has(String(item._id)));
  return [...both, ...extra].slice(0, MAX_SIMILAR);
};

const keywordsFor = async (workspace, keywords, read) => {
  const found = await byWords(
    workspace,
    toWords(keywords.join(' ')),
    read.hash,
  );
  const words = logWords(read.log ?? '');
  if (found.length || words.every((word) => keywords.includes(word))) {
    return { terms: toWords(keywords.join(' ')), found };
  }
  const terms = toWords(words.join(' '));
  return { terms, found: await byWords(workspace, terms, read.hash) };
};

export const findMatches = async (workspace, read, analysis) => {
  const vector = await embed(
    toText({ ...analysis, signature: read.signature }),
  );
  const [exact, words, senses] = await Promise.all([
    findExact(workspace, read),
    keywordsFor(workspace, analysis.keywords ?? [], read),
    bySense(workspace, vector, read.hash),
  ]);
  const similar = merge(words.found, senses)
    .filter((item) => !exact?._id.equals(item._id))
    .map(toSimilar(words.terms));
  return { exact, similar };
};
