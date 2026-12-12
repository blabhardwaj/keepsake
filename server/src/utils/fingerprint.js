import { createHash } from 'node:crypto';
import { env } from '../config/env.js';
import { redact } from './redact.js';

const FRAME =
  /^\s*(?:at\s+\S|File "[^"]+", line \d+|\S+\.(?:[cm]?[jt]sx?|py|java|kt|go|rb|php|cs|rs):\d+)/;
const ERROR =
  /error|exception|fatal|panic|fail|denied|refused|timed? ?out|killed|crash|unauthorized|forbidden|unavailable|expired/i;

export const MAX_LOG = 20000;
const MAX_LINE = 1000;
const DEEP = 20;
const KEEP = String.raw`(?<!(?:(?:code|status|errno|exit|sqlstate)\w{0,20}["']?[\s:=([-]{0,4}|\berror\s\(?))`;
const POD = '[0-9a-hj-np-tv-xz]';
const FILE = String.raw`\.(?:[cm]?[jt]sx?|py|java|kt|go|rb|php|cs|rs)`;

const RULES = [
  [
    /\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d)?(?:[.,]\d+)?(?:Z|\s?[+-]\d\d:?\d\d)?/g,
    '<ts>',
  ],
  [/\d{1,2}\/[a-z]{3}\/\d{4}:\d\d:\d\d:\d\d(?: [+-]\d{4})?/gi, '<ts>'],
  [/\b[a-z]{3} {1,2}\d{1,2} \d\d:\d\d:\d\d\b/gi, '<ts>'],
  [/\b\d\d:\d\d:\d\d(?:[.,]\d+)?\b/g, '<ts>'],
  [/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, '<uuid>'],
  [
    /\b((?:req|request|trace|span|correlation)[-_ ]?id["']?\s?[=:]\s?["']?)[\w-]+/gi,
    '$1<id>',
  ],
  [/\b(req|trace|span)[-_](?=[a-z]*\d)[a-z0-9]+\b/gi, '$1-<id>'],
  [/[\w.+-]{1,64}@[\w-]+(?:\.[\w-]+)+/g, '<email>'],
  [/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '<ip>'],
  [/\bip(?:-\d{1,3}){4}\b/g, 'ip-<ip>'],
  [/\b[23f][0-9a-f]{3}:[0-9a-f:]{2,}/gi, '<ip>'],
  [new RegExp(`${KEEP}\\b0x[0-9a-f]+`, 'gi'), '<hex>'],
  [new RegExp(`-(?=[a-z]*\\d)${POD}{6,10}-(?:${POD}{4,5})\\b`, 'g'), '-<pod>'],
  [new RegExp(`\\b${KEEP}(?=[a-f]*\\d)[0-9a-f]{8,}\\b`, 'gi'), '<hex>'],
  [new RegExp(`(${FILE}):\\d+(?::\\d+)?`, 'g'), '$1:<n>'],
  [/(", line )\d+/g, '$1<n>'],
  [/:\d+:\d+(?=\)?\s*$)/g, ':<n>'],
  [/\b\d+(?:\.\d+)?(?=\s?(?:ms|s|m|h|[kmg]i?b|bytes|seconds)\b)/gi, '<n>'],
  [/\/\d+\b/g, '/<n>'],
  [
    new RegExp(
      String.raw`\b${KEEP}(?<!(?:<ip>|localhost|[\w-]{1,63}\.[\w.-]{1,253}|:\/\/[\w-]{1,63}):)(?<!\b(?:ora|tns|pls|http)-)(?![1-5]\d\d\b)\d+\b`,
      'gi',
    ),
    '<n>',
  ],
];

export const normalize = (line) =>
  RULES.reduce((out, [pattern, label]) => out.replace(pattern, label), line)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const toLines = (log) => log.split(/\r?\n/).filter((line) => line.trim());

export const errorLine = (log) => {
  const lines = toLines(log).filter((line) => !FRAME.test(line));
  return (lines.find((line) => ERROR.test(line)) ?? lines[0] ?? '').trim();
};

const toHash = (lines) =>
  createHash('sha256').update(lines.join('\n')).digest('hex');

export const fingerprint = (log, depth = env.FINGERPRINT_FRAMES) => {
  const frames = toLines(log)
    .filter((line) => FRAME.test(line))
    .slice(0, DEEP)
    .map(normalize);
  const lines = [normalize(errorLine(log)), ...frames.slice(0, depth)];
  const signature = lines.map((line) => line.slice(0, MAX_LINE)).join('\n');
  const deep = toHash(['deep', lines[0], ...frames]);
  return { hash: toHash(lines), signature, deep };
};

export const clip = (text, max) => {
  if (text.length <= max) return text;
  const tail = Math.floor(max / 3);
  return `${text.slice(0, max - tail - 5)}\n...\n${text.slice(-tail)}`;
};

export const readLog = (rawLog) => {
  const log = redact(rawLog);
  return { log: clip(log, MAX_LOG), ...fingerprint(log) };
};
