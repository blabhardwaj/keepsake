import { useState } from 'react';
import { useNavigate } from 'react-router';
import { splitOut } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import { useName } from '../hooks/useName.js';
import { ErrorBanner } from './StateViews.jsx';

function Confirm({ action, onCancel }) {
  const { run, busy, error } = action;
  return (
    <div role="alertdialog" className="mt-2.5 flex flex-col gap-2">
      <p className="text-[0.8125rem]">
        Move this occurrence to its own incident? Groq reads it again.
      </p>
      <ErrorBanner error={error} />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={run}
          className="btn-small btn-dark"
        >
          {busy ? 'Splitting…' : 'Split it out'}
        </button>
        <button type="button" onClick={onCancel} className="btn-small">
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function SplitOut({ incidentId, occurrenceId }) {
  const navigate = useNavigate();
  const [name] = useName();
  const [isAsking, setAsking] = useState(false);
  const action = useAction(async () => {
    const by = name.trim() || undefined;
    const created = await splitOut(incidentId, occurrenceId, { by });
    navigate(`/incidents/${created._id}`);
  });
  if (isAsking) {
    return <Confirm action={action} onCancel={() => setAsking(false)} />;
  }
  return (
    <button
      type="button"
      onClick={() => setAsking(true)}
      className="btn-small mt-2.5"
    >
      Split into a new incident
    </button>
  );
}
