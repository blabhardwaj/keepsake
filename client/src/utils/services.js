import { createContext, useContext } from 'react';

const COLORS = [
  '#2F6BFF',
  '#DB2777',
  '#0A0A0B',
  '#15803D',
  '#0369A1',
  '#7C3AED',
  '#B45309',
  '#475569',
];

export const Services = createContext([]);

export const useColor = () => {
  const names = useContext(Services).toSorted();
  return (name) => COLORS[Math.max(0, names.indexOf(name)) % COLORS.length];
};
