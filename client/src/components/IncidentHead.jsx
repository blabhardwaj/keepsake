import { plural, timeAgo, toDay } from '../utils/format.js';
import {
  RecurredBadge,
  ServiceTile,
  SeverityBadge,
  StatusBadge,
} from './Badges.jsx';

export default function IncidentHead({ incident, prefix = '' }) {
  const { title, service, severity, status, recurred } = incident;
  const facts = [
    service,
    `first seen ${toDay(incident.firstSeenAt)}`,
    `seen ${plural(incident.occurrenceCount, 'time')}`,
    `last ${timeAgo(incident.lastSeenAt)}`,
  ];
  return (
    <div className="flex items-start gap-4">
      <ServiceTile name={service} size="large" />
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="title-1 wrap-anywhere">{prefix + title}</h1>
        <div className="text-soft flex flex-wrap items-center gap-1.5 text-[0.8125rem]">
          <SeverityBadge value={severity} />
          <StatusBadge value={status} />
          {recurred && <RecurredBadge />}
          <span>{facts.join(' · ')}</span>
        </div>
      </div>
    </div>
  );
}
