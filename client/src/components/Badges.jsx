import { capital, initials } from '../utils/format.js';
import { useColor } from '../utils/services.js';
import Icon from './Icon.jsx';

const SEVERITY = {
  low: 'bg-ground text-zinc-800',
  medium: 'bg-sky-100 text-sky-800',
  high: 'bg-rose-100 text-rose-800',
  critical: 'bg-red-600 text-white',
};

const STATUS = {
  open: 'bg-yellow-100 text-yellow-800',
  resolved: 'bg-green-100 text-green-800',
};

const SIZES = {
  small: 'size-6 rounded-lg text-[0.625rem]',
  medium: 'size-8 rounded-[0.625rem] text-[0.6875rem]',
  large: 'size-13 rounded-2xl text-base',
};

export function SeverityBadge({ value }) {
  return <span className={`pill ${SEVERITY[value]}`}>{capital(value)}</span>;
}

export function StatusBadge({ value }) {
  return <span className={`pill ${STATUS[value]}`}>{capital(value)}</span>;
}

export function RecurredBadge() {
  return (
    <span className="pill bg-rose-100 text-rose-800">
      <Icon name="repeat" size={12} />
      Recurred after fix
    </span>
  );
}

export function ServiceTile({ name, size = 'small' }) {
  const colorOf = useColor();
  return (
    <span
      aria-hidden="true"
      style={{ background: colorOf(name) }}
      className={`inline-flex flex-none items-center justify-center font-semibold text-white ${SIZES[size]}`}
    >
      {initials(name)}
    </span>
  );
}

export function IconTile({ name, className }) {
  return (
    <span
      className={`inline-flex size-6 flex-none items-center justify-center rounded-lg ${className}`}
    >
      <Icon name={name} size={14} />
    </span>
  );
}
