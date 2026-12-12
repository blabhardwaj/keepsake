import { toReports } from '../utils/hookLog.js';
import { analyze } from './groq.js';
import { saveReport } from './report.js';

export const takeHook = async (kind, body) => {
  const saved = [];
  for (const report of toReports(kind, body)) {
    const { incident, created } = await saveReport(report, ({ log }) =>
      analyze({ ...report, log }),
    );
    saved.push({ _id: incident._id, title: incident.title, created });
  }
  return { saved };
};
