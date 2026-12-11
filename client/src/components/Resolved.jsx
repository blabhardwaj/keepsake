import { reopen } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import { useName } from '../hooks/useName.js';
import { toDay } from '../utils/format.js';
import Fix from './Fix.jsx';
import { ErrorBanner } from './StateViews.jsx';

export default function Resolved({ incident, onDone }) {
  const [name] = useName();
  const { run, busy, error } = useAction(async () => {
    await reopen(incident._id, { by: name.trim() || undefined });
    onDone();
  });
  const fix = incident.resolutions.at(-1);
  return (
    <section className="card-body">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">
            {incident.recurred ? "This fix didn't hold" : 'How it was fixed'}
          </h2>
          <p className="text-soft text-[0.8125rem]">
            {`${fix.resolvedBy} on ${toDay(fix.resolvedAt)}`}
            {incident.recurred &&
              '. The error came back after that, so reopen it to record the new fix.'}
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={run}
          className={incident.recurred ? 'btn-dark' : 'btn'}
        >
          Reopen
        </button>
      </div>
      <ErrorBanner error={error} />
      <Fix fix={fix} />
    </section>
  );
}
