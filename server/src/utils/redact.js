const MASK = '[REDACTED]';

const NAMES =
  'password|passwd|pwd|passphrase|secret|token|api[_-]?key|access[_-]?key|account[_-]?key|private[_-]?key|secret[_-]?key|session[_-]?(?:id|key)';
const VALUE = String.raw`"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s,;&}]+`;
const PREFIX = String.raw`gh[pousr]_|github_pat_|glpat-|gsk_|sk-|[sr]k_(?:live|test)_|xox[abprs]-|xapp-|shp(?:at|ss)_|hf_|npm_|whsec_`;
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

const CANDIDATE = /(?<![\w+=-])[\w+=-]{24,}(?![\w+=-])/g;
const NEAR =
  /(?:key|token|secret|auth|credential|passw|pwd|sig|bearer|session|cookie)[^\n]{0,30}$/i;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const entropy = (word) => {
  const counts = new Map();
  for (const char of word) counts.set(char, (counts.get(char) ?? 0) + 1);
  let bits = 0;
  for (const count of counts.values()) {
    const share = count / word.length;
    bits -= share * Math.log2(share);
  }
  return bits;
};

const isMixed = (word) => /\d/.test(word) && /[a-z]/i.test(word);

const isRandom = (word, before) => {
  if (!isMixed(word) || UUID.test(word) || word.includes(MASK)) return false;
  const bits = entropy(word);
  if (NEAR.test(before)) return bits >= 3.5;
  return (
    word.length >= 40 && bits >= 4.5 && /[a-z]/.test(word) && /[A-Z]/.test(word)
  );
};

const maskRandom = (text) =>
  text.replace(CANDIDATE, (word, at) =>
    isRandom(word, text.slice(Math.max(0, at - 40), at)) ? MASK : word,
  );

export const redact = (text) =>
  maskRandom(
    RULES.reduce((out, [pattern, mask]) => out.replace(pattern, mask), text),
  );
