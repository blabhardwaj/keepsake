import { readFile } from 'node:fs/promises';
import { closeDb, connectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { analyze } from '../services/groq.js';
import { listIncidents, resolveIncident } from '../services/incident.js';
import { saveReport } from '../services/report.js';
import { firstSpace } from '../services/team.js';
import { readLog } from './fingerprint.js';

const HOUR = 3_600_000;
const now = Date.now();
const ago = (hours) => new Date(now - hours * HOUR);

const load = (name) =>
  readFile(new URL(`../../../samples/${name}`, import.meta.url), 'utf8');

const addIncident = async ({ file, fields, seen, fix, ...report }) => {
  const rawLog = await load(file);
  const { log } = readLog(rawLog);
  const found = await analyze({ ...report, log });
  const body = { ...report, rawLog, analysis: { ...found, ...fields } };

  const isBefore = (hours) => !fix || hours > fix.hours;
  let incident;
  for (const hours of seen.filter(isBefore)) {
    ({ incident } = await saveReport(space, { ...body, at: ago(hours) }));
  }
  if (fix) {
    const { hours, ...details } = fix;
    await resolveIncident(space, incident._id, { ...details, at: ago(hours) });
  }
  for (const hours of seen.filter((value) => !isBefore(value))) {
    await saveReport(space, { ...body, at: ago(hours) });
  }
  console.log(`${fields.title}: ${seen.length} times (${found.aiStatus})`);
};

await connectDb(env.MONGODB_URI);
const space = (await firstSpace())?._id ?? null;
const { total } = await listIncidents(space, { page: 1, limit: 1 });
if (total) {
  console.log(
    `The database already has ${total} incidents. Nothing was added.`,
  );
} else {
  for (const item of JSON.parse(await load('seed.json'))) {
    await addIncident(item);
  }
}
await closeDb();
