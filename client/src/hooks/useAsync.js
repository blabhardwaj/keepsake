import { useCallback, useEffect, useState } from 'react';

export const useAsync = (load, deps) => {
  const [state, setState] = useState({ loading: true });
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    let isLive = true;
    const update = (next) => isLive && setState(next);
    setState(({ data }) => ({ data, loading: true }));
    load().then(
      (data) => update({ data, loading: false }),
      (error) => update({ error, loading: false }),
    );
    return () => {
      isLive = false;
    };
  }, [...deps, turn]);

  const reload = useCallback(() => setTurn((value) => value + 1), []);
  return { ...state, reload };
};
