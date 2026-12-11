import { useNavigate } from 'react-router';
import { removeIncident } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import { plural } from '../utils/format.js';
import { ErrorBanner } from './StateViews.jsx';

export default function DeletePanel({ incident, onCancel }) {
  const navigate = useNavigate();
  const { run, busy, error } = useAction(async () => {
    await removeIncident(incident._id);
    navigate('/incidents', { replace: true });
  });
  return (
    <section
      role="alertdialog"
      aria-label="Delete incident"
      className="card-body border-red-300 bg-red-50"
    >
      <p>{`Delete this incident and its ${plural(incident.occurrenceCount, 'occurrence')}? The recorded fixes go with it, and there's no undo.`}</p>
      <ErrorBanner error={error} />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={run}
          className="btn border-red-700 bg-red-700 text-white hover:bg-red-800"
        >
          Delete incident
        </button>
        <button type="button" onClick={onCancel} className="btn">
          Keep it
        </button>
      </div>
    </section>
  );
}
