import { capital, toDayTime } from '../utils/format.js';
import SplitOut from './SplitOut.jsx';

const COLORS = {
  production: 'bg-rose-100 text-rose-800',
  staging: 'bg-sky-100 text-sky-800',
  development: 'bg-ground text-zinc-800',
};

function Item({ occurrence, incidentId, canSplit }) {
  const { occurredAt, environment, source, reportedBy, rawLog } = occurrence;
  return (
    <li className="border-hair border-t px-5 py-3">
      <details>
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2.5">
          <span className="font-medium">{toDayTime(occurredAt)}</span>
          <span className={`pill ${COLORS[environment]}`}>{environment}</span>
          <span className="text-soft text-[0.8125rem]">{`${capital(source)} · reported by ${reportedBy}`}</span>
          <span className="pill bg-ground ml-auto py-1">Log</span>
        </summary>
        <pre className="bg-ink mt-2.5 max-h-96 overflow-auto rounded-xl px-3.5 py-3 font-mono text-xs leading-relaxed text-zinc-200">
          {rawLog}
        </pre>
        {canSplit && (
          <SplitOut incidentId={incidentId} occurrenceId={occurrence._id} />
        )}
      </details>
    </li>
  );
}

export default function Occurrences({ items, total, incidentId }) {
  const isPartial = total > items.length;
  return (
    <section className="card pt-4.5 pb-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3">
        <h2 className="text-base">Occurrences</h2>
        <span className="text-soft text-[0.8125rem]">
          {isPartial
            ? `Latest ${items.length} of ${total}`
            : `${total} total · latest first`}
        </span>
      </div>
      <ol>
        {items.map((occurrence) => (
          <Item
            key={occurrence._id}
            occurrence={occurrence}
            incidentId={incidentId}
            canSplit={total > 1}
          />
        ))}
      </ol>
    </section>
  );
}
