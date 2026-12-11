import { useState } from 'react';

export const useAction = (action) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = async (...args) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action(...args);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (path) =>
    error?.details?.find((detail) => detail.path.startsWith(path))?.message;

  return { run, busy, error, fieldError };
};
