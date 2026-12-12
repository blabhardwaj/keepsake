const MASK = '[REDACTED]';

const NAMES =
  'password|passwd|pwd|passphrase|secret|token|api[_-]?key|access[_-]?key|account[_-]?key|private[_-]?key|secret[_-]?key|session[_-]?(?:id|key)';
const VALUE = String.raw`"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s,;&}]+`;
const PREFIX = String.raw`gh[pousr]_|github_pat_|glpat-|gsk_|sk-|[sr]k_(?:live|test)_|xox[abprs]-|xapp-|shp(?:at|ss)_|hf_|npm_`;
const SCHEME = 'basic|digest|token|apikey|api-key|key|negotiate|ntlm';
const HOOKS = String.raw`hooks\.slack\.com\/services|discord(?:app)?\.com\/api\/webhooks`;

const RULES = [
  [
    /-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----|$)/g,
    MASK,
  ],
  [new RegExp(`(${HOOKS})\\/[\\w/-]+`, 'gi'), `$1/${MASK}`],
  [/(:\/\/)[^\s/]+@/g, `$1${MASK}@`],
  [/(\b(?:set-)?cookie\s*:\s*)[^\r\n]+/gi, `$1${MASK}`],
  [
    new RegExp(`(authorization\\W{1,6}(?:${SCHEME})\\s+)[^\\s"',]+`, 'gi'),
    `$1${MASK}`,
  ],
  [/(\bbearer\s+)(?!token\b)[\w.~+/=-]+/gi, `$1${MASK}`],
  [/\beyJ[\w-]+\.[\w-]+(?:\.[\w-]*)?/g, MASK],
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, MASK],
  [/\bAIza[\w-]{30,}/g, MASK],
  [/\bya29\.[\w.-]{20,}/g, MASK],
  [/\bSG\.[\w-]{16,}\.[\w-]{16,}/g, MASK],
  [new RegExp(`\\b(?:${PREFIX})[\\w-]{16,}`, 'g'), MASK],
  [
    /([?&](?:sig|signature|x-amz-signature|x-amz-credential|key)=)[^&\s#"']+/gi,
    `$1${MASK}`,
  ],
  [
    /\b([A-Z0-9_]*(?:PASSWORD|SECRET|TOKEN|API_KEY|PRIVATE_KEY)[A-Z0-9_]*=)[^\s"']+/g,
    `$1${MASK}`,
  ],
  [
    new RegExp(String.raw`((?:${NAMES})["'\\]*\s*[=:]\s*)(?:${VALUE})`, 'gi'),
    `$1${MASK}`,
  ],
];

export const redact = (text) =>
  RULES.reduce((out, [pattern, mask]) => out.replace(pattern, mask), text);
