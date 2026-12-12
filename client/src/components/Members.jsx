import { useState } from 'react';
import { removeMember, resetMember } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import { ErrorBanner } from './StateViews.jsx';

const SHOW_ONCE =
  'Give them this password. It is shown once, and they pick a new one when they log in:';

function Actions({ reset, remove }) {
  return (
    <span className="flex gap-2">
      <button
        type="button"
        onClick={reset.run}
        disabled={reset.busy}
        className="btn-small"
      >
        Reset password
      </button>
      <button
        type="button"
        onClick={remove.run}
        disabled={remove.busy}
        className="btn-small"
      >
        Remove
      </button>
    </span>
  );
}

function Member({ member, isOwner, onChange }) {
  const [temp, setTemp] = useState('');
  const reset = useAction(async () => {
    setTemp((await resetMember(member._id)).password);
  });
  const remove = useAction(async () => {
    if (!window.confirm(`Remove ${member.name} from the team?`)) return;
    await removeMember(member._id);
    onChange();
  });
  const canEdit = isOwner && !member.isYou;
  return (
    <li className="border-line flex flex-col gap-2 border-t py-3 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold">
            {member.name}
            {member.isYou && ' (you)'}
          </span>
          <span className="text-soft text-[0.8125rem]">
            {`${member.email} · ${member.role}`}
          </span>
        </span>
        {canEdit && <Actions reset={reset} remove={remove} />}
      </div>
      {temp && (
        <p className="text-[0.8125rem]">
          {SHOW_ONCE} <code className="bg-ground rounded px-1.5">{temp}</code>
        </p>
      )}
      <ErrorBanner error={reset.error ?? remove.error} />
    </li>
  );
}

export default function Members({ members, isOwner, onChange }) {
  return (
    <section className="card-body">
      <h2 className="text-lg">Members</h2>
      <ul>
        {members.map((member) => (
          <Member
            key={member._id}
            member={member}
            isOwner={isOwner}
            onChange={onChange}
          />
        ))}
      </ul>
    </section>
  );
}
