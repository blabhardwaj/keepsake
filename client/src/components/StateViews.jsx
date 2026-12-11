import { Link } from 'react-router';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';

function Notice({ icon, title, text, children, role }) {
  return (
    <section
      role={role}
      className="mx-auto flex max-w-sm flex-col items-center gap-2.5 px-6 py-16 text-center"
    >
      {icon}
      <h2 className="mt-1.5 text-lg">{title}</h2>
      <p className="text-soft leading-normal">{text}</p>
      <div className="mt-1.5">{children}</div>
    </section>
  );
}

export function EmptyView() {
  return (
    <Notice
      icon={<Logo size={64} isMuted />}
      title="No incidents yet"
      text="Report your first error. Next time it shows up, keepsake will remember the fix."
    >
      <Link to="/report" className="btn-dark">
        Report an error
      </Link>
    </Notice>
  );
}

export function ErrorView({ error, onRetry }) {
  const isOffline = error.code === 'NETWORK';
  return (
    <Notice
      role="alert"
      icon={
        <span className="inline-flex size-14 items-center justify-center rounded-[1.125rem] bg-rose-100 text-rose-700">
          <Icon name={isOffline ? 'offline' : 'alert'} size={26} />
        </span>
      }
      title={isOffline ? "Can't reach the server" : 'Something went wrong'}
      text={
        isOffline
          ? 'Check that the API is running, then try again.'
          : error.message
      }
    >
      <button type="button" className="btn" onClick={onRetry}>
        Try again
      </button>
    </Notice>
  );
}

export function MissingView({ title = "This incident doesn't exist" }) {
  return (
    <Notice
      icon={<p className="font-display text-[2.75rem] font-bold">404</p>}
      title={title}
      text="It may have been deleted, or the link is wrong."
    >
      <Link to="/incidents" className="btn">
        Back to incidents
      </Link>
    </Notice>
  );
}

export function LoadingView({ label = 'Loading…', rows = 3 }) {
  return (
    <div role="status" className="flex animate-pulse flex-col gap-3 p-5">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <span className="bg-hair size-8 rounded-[0.625rem]" />
          <span className="flex flex-1 flex-col gap-1.5">
            <span className="bg-hair h-2.5 w-2/3 rounded-full" />
            <span className="bg-ground h-2 w-1/3 rounded-full" />
          </span>
        </div>
      ))}
      <p className="text-faint text-[0.8125rem]">{label}</p>
    </div>
  );
}

export function AsyncView({ state, children }) {
  const { data, error, reload } = state;
  if (error?.status === 404) return <MissingView />;
  if (error) return <ErrorView error={error} onRetry={reload} />;
  return data ? children(data) : <LoadingView />;
}

export function ErrorBanner({ error }) {
  if (!error) return null;
  return (
    <p
      role="alert"
      className="rounded-[0.875rem] border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800"
    >
      {error.message}
    </p>
  );
}
