import { Incident } from '../models/Incident.js';
import { logWords } from '../utils/keywords.js';
import { isRecurred } from './recurred.js';

const MIN_SCORE = 3;
const MAX_SIMILAR = 3;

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

const findExact = async (hash) => {
  const found = await Incident.findOne({ fingerprints: hash })
    .select(
      'title service severity status occurrenceCount lastSeenAt resolutions',
    )
    .lean();
  if (!found) return null;
  const { resolutions, ...incident } = found;
  return {
    ...incident,
    recurred: isRecurred(found),
    resolution: lastFix(found),
  };
};

const findSimilar = async (keywords, hash) => {
  const terms = toWords(keywords.join(' '));
  if (!terms.length) return [];

  const score = { $meta: 'textScore' };
  const found = await Incident.find(
    { $text: { $search: terms.join(' ') }, fingerprints: { $ne: hash } },
    { score },
  )
    .sort({ score })
    .limit(MAX_SIMILAR)
    .lean();

  return found
    .filter((incident) => incident.score >= MIN_SCORE)
    .map((incident) => ({
      _id: incident._id,
      title: incident.title,
      service: incident.service,
      severity: incident.severity,
      status: incident.status,
      recurred: isRecurred(incident),
      occurrenceCount: incident.occurrenceCount,
      score: incident.score,
      matchedTerms: matchedTerms(terms, incident),
      lastFix: lastFix(incident),
    }));
};

export const findMatches = async (hash, keywords, log = '') => {
  const [exact, similar] = await Promise.all([
    findExact(hash),
    findSimilar(keywords, hash),
  ]);
  const words = logWords(log);
  if (similar.length || words.every((word) => keywords.includes(word))) {
    return { exact, similar };
  }
  return { exact, similar: await findSimilar(words, hash) };
};
