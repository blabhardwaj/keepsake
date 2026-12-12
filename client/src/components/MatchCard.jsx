import { Link } from 'react-router';
import { plural, toDay } from '../utils/format.js';
import { RecurredBadge, ServiceTile, StatusBadge } from './Badges.jsx';
import Fix from './Fix.jsx';
import Icon from './Icon.jsx';

function ExactHead({ match }) {
  const { title, service, status, lastSeenAt, occurrenceCount, resolution } =
    match;
  const facts = [service, `last seen ${toDay(lastSeenAt)}`];
  if (resolution)
    facts.push(
      `fixed by ${resolution.resolvedBy} on ${toDay(resolution.resolvedAt)}`,
    );
  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="pill bg-green-700 py-1 font-semibold text-white">
          <Icon name="check" size={12} />
          Exact match
        </span>
        <span className="text-soft text-[0.8125rem]">
          Same error signature · seen {plural(occurrenceCount, 'time')}
        </span>
        <StatusBadge value={status} />
        {match.recurred && <RecurredBadge />}
      </div>
      <div className="flex items-center gap-3">
        <ServiceTile name={service} size="medium" />
        <div className="min-w-0">
          <h2 className="text-[1.3125rem] wrap-anywhere">{title}</h2>
          <p className="text-soft text-[0.8125rem]">{facts.join(' · ')}</p>
        </div>
      </div>
    </>
  );
}

export function ExactCard({ match, onLog, busy }) {
  return (
    <section className="card flex flex-col gap-3.5 border-2 border-green-600 p-5">
      <ExactHead match={match} />
      {match.resolution ? (
        <Fix
          fix={match.resolution}
          causeLabel="Root cause on record"
          stepsLabel={
            match.recurred ? "Last fix, which didn't hold" : 'Last recorded fix'
          }
        />
      ) : (
        <p className="bg-panel text-soft rounded-[0.875rem] p-4">
          The team has seen this before, but nobody has recorded a fix yet.
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={onLog}
          className="btn-dark"
        >
          Log as occurrence
        </button>
        <Link to={`/incidents/${match._id}`} className="btn">
          View incident
        </Link>
      </div>
    </section>
  );
}

function Reasons({ terms, sense }) {
  return (
    <p className="text-soft flex flex-wrap items-center gap-1.5 text-xs">
      {terms.length > 0 && 'Matched on'}
      {terms.map((term) => (
        <span key={term} className="pill bg-sky-100 font-mono text-sky-800">
          {term}
        </span>
      ))}
      {sense != null && (
        <span className="pill bg-violet-100 text-violet-800">
          {`Close in meaning (${Math.round(sense * 100)}%)`}
        </span>
      )}
    </p>
  );
}

function SimilarItem({ match, onLink, busy }) {
  const { _id, title, service, matchedTerms, lastFix } = match;
  return (
    <li className="bg-panel flex flex-wrap items-center gap-3 rounded-[0.875rem] px-3.5 py-3">
      <ServiceTile name={service} size="medium" />
      <div className="flex min-w-0 flex-1 basis-55 flex-col gap-1">
        <Link
          to={`/incidents/${_id}`}
          className="font-semibold hover:underline"
        >
          {title}
        </Link>
        <Reasons terms={matchedTerms} sense={match.sense} />
        <p className="text-[0.8125rem] wrap-anywhere text-zinc-800">
          {lastFix
            ? `Last fix${match.recurred ? " (didn't hold)" : ''}: ${lastFix.fixSteps.join(', ')}`
            : 'No fix recorded yet'}
        </p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => onLink(_id)}
        className="btn border-ink"
      >
        Same problem
      </button>
    </li>
  );
}

export function SimilarCard({ matches, onLink, busy }) {
  return (
    <section className="card-body">
      <h2 className="text-base">
        Similar
        <span className="text-soft font-sans text-[0.8125rem] font-normal">
          {' '}
          · confirm before linking
        </span>
      </h2>
      <ul className="flex flex-col gap-2">
        {matches.map((match) => (
          <SimilarItem
            key={match._id}
            match={match}
            onLink={onLink}
            busy={busy}
          />
        ))}
      </ul>
    </section>
  );
}
