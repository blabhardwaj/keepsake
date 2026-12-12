import { useEffect, useState } from 'react';
import { LOCKED, logIn } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import Logo from './Logo.jsx';
import { ErrorBanner } from './StateViews.jsx';

function Lock({ onOpen }) {
  const [password, setPassword] = useState('');
  const { run, busy, error } = useAction(async () => {
    await logIn(password);
    onOpen();
  });
  const submit = (event) => {
    event.preventDefault();
    run();
  };
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <form onSubmit={submit} className="card-body w-full max-w-sm gap-4">
        <Logo size={40} />
        <h1 className="text-xl">This keepsake is locked</h1>
        <label className="flex flex-col gap-1.5">
          <span className="font-medium">Team password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            className="field min-h-10"
          />
        </label>
        <ErrorBanner error={error} />
        <button type="submit" disabled={busy} className="btn-dark">
          {busy ? 'Checking…' : 'Unlock'}
        </button>
      </form>
    </main>
  );
}

export default function Gate({ children }) {
  const [isLocked, setLocked] = useState(false);

  useEffect(() => {
    const lock = () => setLocked(true);
    window.addEventListener(LOCKED, lock);
    return () => window.removeEventListener(LOCKED, lock);
  }, []);

  if (isLocked) return <Lock onOpen={() => setLocked(false)} />;
  return children;
}
