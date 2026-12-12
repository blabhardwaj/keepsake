import { analyze } from '../services/groq.js';
import * as incidents from '../services/incident.js';
import { findMatches } from '../services/match.js';
import { draft, savePostmortem } from '../services/postmortem.js';
import { linkReport, saveReport } from '../services/report.js';
import { splitOccurrence } from '../services/split.js';
import { readLog } from '../utils/fingerprint.js';

export const analyzeLog = async ({ valid: { body } }, res) => {
  const { log, hash } = readLog(body.rawLog);
  const analysis = await analyze({ ...body, log });
  const matches = await findMatches(hash, analysis.keywords, log);
  res.json({ fingerprint: hash, analysis, matches });
};

export const save = async ({ valid: { body } }, res) => {
  const { incident, created } = await saveReport(body);
  res.status(created ? 201 : 200).json(incident);
};

export const link = async ({ valid: { params, body } }, res) =>
  res.status(201).json(await linkReport(params.id, body));

export const split = async ({ valid: { params, body } }, res) =>
  res.status(201).json(await splitOccurrence(params, body));

export const list = async ({ valid: { query } }, res) =>
  res.json(await incidents.listIncidents(query));

export const get = async ({ valid: { params } }, res) =>
  res.json(await incidents.getIncident(params.id));

export const edit = async ({ valid: { params, body } }, res) =>
  res.json(await incidents.editIncident(params.id, body));

export const resolve = async ({ valid: { params, body } }, res) =>
  res.json(await incidents.resolveIncident(params.id, body));

export const reopen = async ({ valid: { params, body } }, res) =>
  res.json(await incidents.reopenIncident(params.id, body));

export const draftReport = async ({ valid: { params } }, res) =>
  res.json(await draft(params.id));

export const saveDraft = async ({ valid: { params, body } }, res) =>
  res.json(await savePostmortem(params.id, body));

export const remove = async ({ valid: { params } }, res) => {
  await incidents.removeIncident(params.id);
  res.status(204).end();
};
