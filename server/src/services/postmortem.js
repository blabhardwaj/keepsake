import { Incident } from '../models/Incident.js';
import { Occurrence } from '../models/Occurrence.js';
import { AppError, missing } from '../utils/AppError.js';
import { draftPostmortem } from './groq.js';
import { changeWhen } from './incident.js';

export const draft = async (workspace, id) => {
  const incident = await Incident.findOne({ _id: id, workspace }).lean();
  if (!incident) throw missing();
  if (incident.status !== 'resolved') {
    throw new AppError(
      409,
      'STATE_CONFLICT',
      'Resolve the incident before drafting a postmortem',
    );
  }

  const { markdown } = await draftPostmortem({
    title: incident.title,
    service: incident.service,
    severity: incident.severity,
    summary: incident.analysis?.summary,
    resolutions: incident.resolutions,
    events: incident.events.filter(({ type }) => type !== 'postmortem_saved'),
    occurrenceCount: incident.occurrenceCount,
    firstSeenAt: incident.firstSeenAt,
    lastSeenAt: incident.lastSeenAt,
    environments: await Occurrence.distinct('environment', { incident: id }),
  });
  return { markdown, generatedAt: new Date() };
};

export const savePostmortem = (workspace, id, { content, generatedAt, by }) => {
  const at = new Date();
  return changeWhen(workspace, id, 'resolved', {
    $set: {
      'postmortem.content': content,
      'postmortem.editedAt': at,
      ...(generatedAt && { 'postmortem.generatedAt': generatedAt }),
    },
    $push: { events: { type: 'postmortem_saved', at, by } },
  });
};
