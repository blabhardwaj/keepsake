import { analyze } from '../services/groq.js';
import * as incidents from '../services/incident.js';
import { findMatches } from '../services/match.js';
import { draft, savePostmortem } from '../services/postmortem.js';
import { linkReport, saveReport } from '../services/report.js';
import { splitOccurrence } from '../services/split.js';
import { readLog } from '../utils/fingerprint.js';

const space = (user) => user.workspace._id;

export const analyzeLog = async ({ user, valid: { body } }, res) => {
  const read = readLog(body.rawLog);
  const analysis = await analyze({ ...body, log: read.log });
  const matches = await findMatches(space(user), read, analysis);
  res.json({ fingerprint: read.hash, analysis, matches });
};

export const save = async ({ user, valid: { body } }, res) => {
  const report = { ...body, reportedBy: user.name };
  const { incident, created } = await saveReport(space(user), report);
  res.status(created ? 201 : 200).json(incident);
};

export const link = async ({ user, valid: { params, body } }, res) => {
  const report = { ...body, reportedBy: user.name };
  res.status(201).json(await linkReport(space(user), params.id, report));
};

export const split = async ({ user, valid: { params } }, res) =>
  res
    .status(201)
    .json(await splitOccurrence(space(user), params, { by: user.name }));

export const list = async ({ user, valid: { query } }, res) =>
  res.json(await incidents.listIncidents(space(user), query));

export const get = async ({ user, valid: { params } }, res) =>
  res.json(await incidents.getIncident(space(user), params.id));

export const edit = async ({ user, valid: { params, body } }, res) =>
  res.json(await incidents.editIncident(space(user), params.id, body));

export const resolve = async ({ user, valid: { params, body } }, res) => {
  const fix = { ...body, resolvedBy: user.name };
  res.json(await incidents.resolveIncident(space(user), params.id, fix));
};

export const reopen = async ({ user, valid: { params, body } }, res) => {
  const change = { ...body, by: user.name };
  res.json(await incidents.reopenIncident(space(user), params.id, change));
};

export const draftReport = async ({ user, valid: { params } }, res) =>
  res.json(await draft(space(user), params.id));

export const saveDraft = async ({ user, valid: { params, body } }, res) => {
  const post = { ...body, by: user.name };
  res.json(await savePostmortem(space(user), params.id, post));
};

export const remove = async ({ user, valid: { params } }, res) => {
  await incidents.removeIncident(space(user), params.id);
  res.status(204).end();
};
