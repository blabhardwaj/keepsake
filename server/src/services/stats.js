import { Incident } from '../models/Incident.js';
import { Occurrence } from '../models/Occurrence.js';
import { recurredExpr } from './recurred.js';

const DAY = 86_400_000;

const fields = {
  title: 1,
  service: 1,
  status: 1,
  occurrenceCount: 1,
  lastSeenAt: 1,
  recurred: recurredExpr,
  fixCount: { $size: { $ifNull: ['$resolutions', []] } },
  firstFixMs: {
    $subtract: [{ $first: '$resolutions.resolvedAt' }, '$firstSeenAt'],
  },
};

const isStatus = (status) => ({
  $sum: { $cond: [{ $eq: ['$status', status] }, 1, 0] },
});

const facets = {
  totals: [
    {
      $group: {
        _id: null,
        open: isStatus('open'),
        resolved: isStatus('resolved'),
        occurrences: { $sum: '$occurrenceCount' },
        recurredCount: { $sum: { $cond: ['$recurred', 1, 0] } },
        firstFixMs: { $avg: '$firstFixMs' },
      },
    },
  ],
  top: [
    { $sort: { occurrenceCount: -1, lastSeenAt: -1, _id: 1 } },
    { $limit: 5 },
    { $project: { firstFixMs: 0 } },
  ],
  services: [
    { $group: { _id: '$service', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, service: '$_id', count: 1 } },
  ],
  recurred: [
    { $match: { recurred: true } },
    { $sort: { lastSeenAt: -1, _id: 1 } },
    { $limit: 5 },
    { $project: { firstFixMs: 0 } },
  ],
};

const toDay = (ms) => new Date(ms).toISOString().slice(0, 10);

const countDaily = async (workspace, days) => {
  const today = Date.parse(toDay(Date.now()));
  const start = today - (days - 1) * DAY;
  const format = { date: '$occurredAt', format: '%Y-%m-%d' };
  const rows = await Occurrence.aggregate([
    { $match: { workspace, occurredAt: { $gte: new Date(start) } } },
    { $group: { _id: { $dateToString: format }, count: { $sum: 1 } } },
  ]);
  const counts = new Map(rows.map(({ _id, count }) => [_id, count]));
  return Array.from({ length: days }, (_, index) => {
    const date = toDay(start + index * DAY);
    return { date, count: counts.get(date) ?? 0 };
  });
};

export const getStats = async (workspace, days) => {
  const [[result], daily] = await Promise.all([
    Incident.aggregate([
      { $match: { workspace } },
      { $project: fields },
      { $facet: facets },
    ]),
    countDaily(workspace, days),
  ]);
  const { totals, ...lists } = result;
  const { _id, ...counts } = totals[0] ?? {
    open: 0,
    resolved: 0,
    occurrences: 0,
    recurredCount: 0,
    firstFixMs: null,
  };
  return { ...counts, ...lists, daily };
};
