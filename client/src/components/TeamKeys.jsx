import { useState } from 'react';
import { newHookToken, newInvite, setSentry } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import { Field } from './Fields.jsx';
import { ErrorBanner } from './StateViews.jsx';

const HOOKS =
  'Webhooks send this as X-Keepsake-Token or as a Bearer token. A new one replaces the old one.';
const SAVED =
  'Saved. Enter a new one to replace it, or save empty to remove it.';
const UNSET = 'From your Sentry integration. Used to check each request.';

function Secret({ label, value }) {
  return (
    <p className="text-[0.8125rem]">
      {label}{' '}
      <code className="bg-ground rounded px-1.5 break-all">{value}</code>
    </p>
  );
}

function Block({ title, label, action, children }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">{title}</h3>
      {children}
      <button
        type="button"
        onClick={action.run}
        disabled={action.busy}
        className="btn-small self-start"
      >
        {label}
      </button>
      <ErrorBanner error={action.error} />
    </div>
  );
}

function Keys({ workspace }) {
  const [code, setCode] = useState(workspace.inviteCode);
  const [token, setToken] = useState('');
  const invite = useAction(async () => setCode((await newInvite()).inviteCode));
  const hook = useAction(async () => setToken((await newHookToken()).token));
  return (
    <>
      <Block title="Invite code" label="Make a new code" action={invite}>
        <Secret
          label="New members enter this when they sign up:"
          value={code}
        />
      </Block>
      <Block title="Webhook token" label="Make a new token" action={hook}>
        <p className="text-soft text-[0.8125rem]">{HOOKS}</p>
        {token ? (
          <Secret label="Copy it now. It is shown once:" value={token} />
        ) : (
          <p className="text-[0.8125rem]">
            {workspace.hasHookToken ? 'A token is set.' : 'No token yet.'}
          </p>
        )}
      </Block>
    </>
  );
}

function SentrySecret({ workspace }) {
  const [secret, setValue] = useState('');
  const [isSaved, setSaved] = useState(workspace.hasSentrySecret);
  const action = useAction(async () => {
    setSaved((await setSentry(secret)).hasSentrySecret);
    setValue('');
  });
  const url = `${window.location.origin}/api/hooks/sentry/${workspace._id}`;
  return (
    <Block title="Sentry" label="Save secret" action={action}>
      <Secret label="Webhook URL:" value={url} />
      <Field
        label="Client secret"
        hint={isSaved ? SAVED : UNSET}
        type="password"
        value={secret}
        onChange={(event) => setValue(event.target.value)}
      />
    </Block>
  );
}

export default function TeamKeys({ workspace }) {
  return (
    <section className="card-body gap-5">
      <h2 className="text-lg">Team settings</h2>
      <Keys workspace={workspace} />
      <SentrySecret workspace={workspace} />
    </section>
  );
}
