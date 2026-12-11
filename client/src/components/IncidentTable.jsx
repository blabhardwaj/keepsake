import { Link } from 'react-router';
import { plural, timeAgo } from '../utils/format.js';
import {
  RecurredBadge,
  ServiceTile,
  SeverityBadge,
  StatusBadge,
} from './Badges.jsx';
import Icon from './Icon.jsx';

const WIDE = 'hidden @3xl:table-cell';

const HEADS = [
  ['Incident'],
  ['Service', 'hidden @5xl:table-cell'],
  ['Severity', WIDE],
  ['Status', WIDE],
  ['Seen', WIDE],
  ['Last seen', WIDE],
];

function Badges({ incident }) {
  return (
    <span className="flex flex-wrap gap-1 py-1">
      <StatusBadge value={incident.status} />
      {incident.recurred && <RecurredBadge />}
    </span>
  );
}

function Compact({ incident }) {
  const { severity, occurrenceCount, lastSeenAt } = incident;
  return (
    <span className="text-soft flex flex-wrap items-center gap-1.5 text-xs font-normal @3xl:hidden">
      <SeverityBadge value={severity} />
      <Badges incident={incident} />
      {`seen ${plural(occurrenceCount, 'time')} · ${timeAgo(lastSeenAt)}`}
    </span>
  );
}

function Row({ incident }) {
  const { _id, title, service, errorType, severity } = incident;
  return (
    <tr className="hover:bg-panel">
      <th scope="row" className="px-4 py-3 font-medium">
        <Link
          to={`/incidents/${_id}`}
          className="flex items-center gap-3 hover:underline"
        >
          <ServiceTile name={service} size="medium" />
          <span className="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
            {title}
            {errorType && (
              <span className="text-soft font-mono text-xs font-normal">
                {errorType}
              </span>
            )}
            <Compact incident={incident} />
          </span>
        </Link>
      </th>
      <td className={`px-4 font-mono text-[0.8125rem] ${HEADS[1][1]}`}>
        {service}
      </td>
      <td className={`px-4 ${WIDE}`}>
        <SeverityBadge value={severity} />
      </td>
      <td className={`px-4 ${WIDE}`}>
        <Badges incident={incident} />
      </td>
      <td className={`px-4 font-semibold ${WIDE}`}>
        {incident.occurrenceCount}
      </td>
      <td className={`text-soft px-4 whitespace-nowrap ${WIDE}`}>
        {timeAgo(incident.lastSeenAt)}
      </td>
    </tr>
  );
}

function PageButton({ label, icon, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="btn size-8 min-h-8 p-0"
      {...props}
    >
      <Icon name={icon} size={14} />
    </button>
  );
}

export function Pager({ page, pages, total, limit, onPage }) {
  const first = (page - 1) * limit + 1;
  const last = Math.min(total, first + limit - 1);
  return (
    <div className="border-hair text-soft flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-[0.8125rem]">
      <span>{`Showing ${first} to ${last} of ${total}`}</span>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-2">
          <PageButton
            label="Previous page"
            icon="left"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          />
          <span>{`Page ${page} of ${pages}`}</span>
          <PageButton
            label="Next page"
            icon="right"
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
          />
        </nav>
      )}
    </div>
  );
}

export default function IncidentTable({ items }) {
  return (
    <div className="@container">
      <table className="w-full text-left">
        <thead className="text-soft border-line border-b text-xs">
          <tr>
            {HEADS.map(([head, show = '']) => (
              <th
                key={head}
                scope="col"
                className={`px-4 py-2.5 font-medium ${show}`}
              >
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-hair divide-y">
          {items.map((incident) => (
            <Row key={incident._id} incident={incident} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
