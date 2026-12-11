const MASK = '[REDACTED]';

const NAMES =
  'password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|secret[_-]?key';
const VALUE = String.raw`"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s,;&}]+`;

const RULES = [
  [
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
    MASK,
  ],
  [/(:\/\/)[^\s/]+@/g, `$1${MASK}@`],
  [/(authorization\W{1,6}(?:basic|digest|token)\s+)[^\s"',]+/gi, `$1${MASK}`],
  [/(\bbearer\s+)(?!token\b)[\w.~+/=-]+/gi, `$1${MASK}`],
  [/\beyJ[\w-]+\.[\w-]+(?:\.[\w-]*)?/g, MASK],
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, MASK],
  [/\b(?:gh[pousr]_|gsk_|sk-|xox[abprs]-)[\w-]{16,}/g, MASK],
  [
    new RegExp(String.raw`((?:${NAMES})["'\\]*\s*[=:]\s*)(?:${VALUE})`, 'gi'),
    `$1${MASK}`,
  ],
];

export const redact = (text) =>
  RULES.reduce((out, [pattern, mask]) => out.replace(pattern, mask), text);
