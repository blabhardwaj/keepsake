import { performance } from 'node:perf_hooks';
import { expect, it } from 'vitest';
import {
  errorLine,
  fingerprint,
  MAX_LOG,
  readLog,
} from '../../src/utils/fingerprint.js';

const defaults = {
  timestamp: '2026-05-01T10:20:30.123Z',
  id: 'req-1234',
  ip: '192.0.2.10',
  pod: 'api-6d4cf798b9-bk7sv',
};

const changed = {
  timestamp: '2026-12-10T22:11:10.999+05:30',
  id: 'req-9876',
  ip: '198.51.100.12',
  pod: 'api-7c5dd968f8-kn6bh',
};

const toLog = ({ timestamp, id, ip, pod }) =>
  `${timestamp} Error connection refused request_id=${id} ip=${ip} pod=${pod}`;

it('preserves distinct pod base names in the fingerprint', () => {
  const api = fingerprint(toLog(defaults));
  const worker = fingerprint(
    toLog({ ...defaults, pod: 'worker-7c5dd968f8-kn6bh' }),
  );

  expect(api.signature).toBe(
    '<ts> error connection refused request_id=<id> ip=<ip> pod=api-<pod>',
  );
  expect(worker.signature).toBe(
    '<ts> error connection refused request_id=<id> ip=<ip> pod=worker-<pod>',
  );
  expect(worker.hash).not.toBe(api.hash);
});

it.each([
  { field: 'timestamp', change: { timestamp: changed.timestamp } },
  { field: 'request ID', change: { id: changed.id } },
  { field: 'IP', change: { ip: changed.ip } },
  { field: 'pod', change: { pod: changed.pod } },
  { field: 'all runtime metadata', change: changed },
])('keeps the same hash across changes to $field', ({ change }) => {
  const original = fingerprint(toLog(defaults));
  const variant = fingerprint(toLog({ ...defaults, ...change }));

  expect(original.signature).toBe(
    '<ts> error connection refused request_id=<id> ip=<ip> pod=api-<pod>',
  );
  expect(variant.hash).toBe(original.hash);
});

it.each([
  ['MongoServerError code=11000', 'MongoServerError code=11001'],
  ['Error: HTTP 404', 'Error: HTTP 500'],
])('distinguishes %s from %s', (first, second) => {
  expect(fingerprint(first).hash).not.toBe(fingerprint(second).hash);
});

it('selects the error line and normalizes only the first three frames', () => {
  const frames = [
    'at connect (db.js:12:1)',
    'at load (repo.js:20:4)',
    'at start (app.js:30:1)',
  ];
  const heading = ['INFO starting', '', 'Error: connection refused'];
  const log = [...heading, ...frames, 'at ignored (next.js:1:1)'].join('\n');
  const shifted = [
    ...heading,
    'at connect (db.js:99:2)',
    ...frames.slice(1),
    'at unrelated (other.js:4:9)',
  ].join('\r\n');
  const changedFrame = log.replace('at start', 'at stop');

  expect(errorLine(log)).toBe(heading[2]);
  expect(fingerprint(shifted).hash).toBe(fingerprint(log).hash);
  expect(fingerprint(changedFrame).hash).not.toBe(fingerprint(log).hash);
});

it('returns the deterministic SHA-256 of an empty signature', () => {
  const empty = fingerprint('');

  expect(empty).toMatchObject({
    hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    signature: '',
  });
  expect(readLog('')).toEqual({ log: '', ...empty });
  expect(fingerprint(' \r\n\t')).toEqual(empty);
});

it('hashes differences beyond the truncated signature', () => {
  const prefix = 'error: '.padEnd(1_200, 'x');
  const first = fingerprint(prefix + ' connection refused');
  const second = fingerprint(prefix + ' connection reset');
  const signature = prefix.slice(0, 1_000);

  expect(first.signature).toBe(signature);
  expect(second.signature).toBe(signature);
  expect(first.hash).not.toBe(second.hash);
});

it('fingerprints a 20,000-character line in under one second', () => {
  const line = 'Error: '.padEnd(20_000, 'x');
  const start = performance.now();
  const result = readLog(line);
  const duration = performance.now() - start;

  expect(result.log).toBe(line);
  expect(result.signature).toHaveLength(1_000);
  expect(result.hash).toMatch(/^[0-9a-f]{64}$/);
  expect(duration).toBeLessThan(1_000);
});

it('redacts a secret crossing the log limit and keeps the tail', () => {
  const prefix = 'Error:'.padEnd(MAX_LOG - 13, 'x') + ' password=';
  const result = readLog(prefix + 'fake-password');

  expect(result.log.endsWith(' password=[REDACTED]')).toBe(true);
  expect(result.log).not.toContain('fake-password');
  expect(result.log).toHaveLength(MAX_LOG);
});
