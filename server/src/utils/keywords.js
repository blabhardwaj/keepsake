import { errorLine, normalize } from './fingerprint.js';

const SKIP = new Set(
  `ts n ip hex uuid id pod email the and for with from this that was were
has have had not are but into after before while when then than been being
its can could cannot unable error errors failed failure fail fails
exception warn warning info debug fatal during request response null
undefined true false line file kubernetes k8s nodejs node production
staging development unknown message reason caused req get post put
api requestid request_id trace_id traceid user report service`.split(/\s+/),
);

export const logWords = (log) => {
  const words = normalize(errorLine(log))
    .split(/[^\p{L}\p{N}_]+/u)
    .filter((word) => word.length > 2 && word.length <= 40)
    .filter((word) => !SKIP.has(word) && !/^\d+$/.test(word));
  return [...new Set(words)].slice(0, 10);
};
