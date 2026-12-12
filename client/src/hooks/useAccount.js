import { useSyncExternalStore } from 'react';

let current = null;
const listeners = new Set();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const setAccount = (user) => {
  current = user;
  listeners.forEach((listener) => listener());
};

export const useAccount = () => useSyncExternalStore(subscribe, () => current);
