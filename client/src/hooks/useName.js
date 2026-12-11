import { useSyncExternalStore } from 'react';

const KEY = 'keepsake-name';
const listeners = new Set();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const read = () => localStorage.getItem(KEY) ?? '';

const write = (name) => {
  localStorage.setItem(KEY, name);
  listeners.forEach((listener) => listener());
};

export const useName = () => [useSyncExternalStore(subscribe, read), write];
