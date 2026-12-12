import { useState } from 'react';
import { newHookToken, newInvite, setSentry } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import { Field } from './Fields.jsx';
import { ErrorBanner } from './StateViews.jsx';

const HOOKS =
  'Webhooks send this as X-Keepsake-Token or as a Bearer token. A new one replaces the old one.';

function Secret({ label, value }) {
  return (
    <p className="text-[0.8125rem]">
      {label}{' '}
      <code className="bg-ground rounded px-1.5 break-all">{value}</code>
    </p>
  );
}

function Invite({ code }) {
  const [current, setCurrent] = useState(code);
  const action = useAction(async () =>
    setCurrent((await newInvite()).inviteCode),
  );
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">Invite code</h3>
      <Secret
        label="New members enter this when they sign up:"
        value={current}
      />
      <button
        type="button"
        onClick={action.run}
        disabled={action.busy}
        className="btn-small self-start"
      >
        Make a new code
      </button>
      <ErrorBanner error={action.error} />
    </div>
  );
}

function HookToken({ hasToken }) {
  const [token, setToken] = useState('');
  const action = useAction(async () => setToken((await newHookToken()).token));
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">Webhook token</h3>
      <p className="text-soft text-[0.8125rem]">{HOOKS}</p>
      {token && <Secret label="Copy it now. It is shown once:" value={token} />}
      {!token && (
        <p className="text-[0.8125rem]">
          {hasToken ? 'A token is set.' : 'No token yet.'}
        </p>
      )}
      <button
        type="button"
        onClick={action.run}
        disabled={action.busy}
        className="btn-small self-start"
      >
        Make a new token
      </button>
      <ErrorBanner error={action.error} />
    </div>
  );
}

function SentrySecret({ workspaceId, isSet }) {
  const [secret, setValue] = useState('');
  const [saved, setSaved] = useState(isSet);
  const action = useAction(async () => {
    setSaved((await setSentry(secret)).hasSentrySecret);
    setValue('');
  });
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">Sentry</h3>
      <Secret
        label="Webhook URL:"
        value={`${window.location.origin}/api/hooks/sentry/${workspaceId}`}
      />
      <Field
        label="Client secret"
        hint={
          saved
            ? 'Saved. Enter a new one to replace it, or save empty to remove it.'
            : 'From your Sentry integration. Used to check each request.'
        }
        type="password"
        value={secret}
        onChange={(event) => setValue(event.target.value)}
      />
      <button
        type="button"
        onClick={action.run}
        disabled={action.busy}
        className="btn-small self-start"
      >
        Save secret
      </button>
      <ErrorBanner error={action.error} />
    </div>
  );
}

export default function TeamKeys({ workspace }) {
  return (
    <section className="card-body gap-5">
      <h2 className="text-lg">Team settings</h2>
      <Invite code={workspace.inviteCode} />
      <HookToken hasToken={workspace.hasHookToken} />
      <SentrySecret
        workspaceId={workspace._id}
        isSet={workspace.hasSentrySecret}
      />
    </section>
  );
}
