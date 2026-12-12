import { genericHook, alertHook, sentryHook } from '../validators/hook.js';
import { clip, MAX_LOG } from './fingerprint.js';

const ENV = { prod: 'production', stag: 'staging', dev: 'development' };

const toEnv = (name = '') => {
  const key = name.toLowerCase();
  const found = Object.entries(ENV).find(([short]) => key.startsWith(short));
  return found?.[1] ?? 'production';
};

const toReport = (rawLog, source, environment, at) => ({
  rawLog: clip(rawLog, MAX_LOG),
  environment,
  source,
  reportedBy: source,
  ...(at && { at: new Date(at) }),
});

const fromAlert = ({ labels, annotations, startsAt }) => {
  const { alertname = 'alert', environment, env, ...rest } = labels;
  const about = annotations.summary ?? annotations.message ?? 'firing';
  const lines = [
    `${alertname}: ${about}`,
    annotations.description,
    ...Object.entries(rest).map(([key, value]) => `${key}=${value}`),
  ];
  const log = lines.filter(Boolean).join('\n');
  return toReport(log, 'alertmanager', toEnv(environment ?? env), startsAt);
};

const toFrame = (frame) =>
  `    at ${frame.function ?? '<anonymous>'} (${frame.filename ?? 'unknown'}:${frame.lineno ?? 0})`;

const fromSentry = (body) => {
  const event = body.data?.event ?? body.event ?? {};
  const error = event.exception?.values?.at(-1);
  const head = error
    ? `${error.type ?? 'Error'}: ${error.value ?? ''}`
    : (event.title ?? event.message ?? body.message ?? 'Sentry event');
  const frames = (error?.stacktrace?.frames ?? []).toReversed().map(toFrame);
  const log = [head, ...frames].join('\n');
  return toReport(log, 'sentry', toEnv(event.environment));
};

export const toReports = (kind, body) => {
  if (kind === 'alertmanager') {
    const { alerts } = alertHook.parse(body);
    return alerts.filter((a) => a.status === 'firing').map(fromAlert);
  }
  if (kind === 'sentry') return [fromSentry(sentryHook.parse(body))];
  const { log, ...rest } = genericHook.parse(body);
  return [{ ...rest, rawLog: clip(log, MAX_LOG) }];
};
