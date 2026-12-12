import { useCallback, useEffect, useState } from 'react';
import { getMe, hasToken, LOCKED, logOut } from '../api/api.js';
import { setAccount, useAccount } from '../hooks/useAccount.js';
import AuthForm from './AuthForm.jsx';
import Logo from './Logo.jsx';
import PasswordForm from './PasswordForm.jsx';

const FORCED =
  'Your password was reset by the team owner. Use the one they gave you, then pick your own.';

function Screen({ children }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4">
      <Logo size={40} />
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}

export default function Gate({ children }) {
  const user = useAccount();
  const [isChecking, setChecking] = useState(hasToken());

  const load = useCallback(async () => {
    if (!hasToken()) return setAccount(null);
    try {
      setAccount(await getMe());
    } catch {
      logOut();
      setAccount(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(LOCKED, load);
    return () => window.removeEventListener(LOCKED, load);
  }, [load]);

  if (isChecking) return <Screen>Checking your session…</Screen>;
  if (!user) {
    return (
      <Screen>
        <AuthForm />
      </Screen>
    );
  }
  if (user.mustChange) {
    return (
      <Screen>
        <PasswordForm title="Choose a new password" intro={FORCED} />
      </Screen>
    );
  }
  return children;
}
