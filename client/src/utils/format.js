const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const day = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const time = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
});
const utcDay = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export const toDay = (date) => day.format(new Date(date));
export const toUtcDay = (date) => utcDay.format(new Date(date));
export const toDayTime = (date) =>
  `${toDay(date)}, ${time.format(new Date(date))}`;

export const timeAgo = (date) => {
  const ms = Date.now() - new Date(date);
  if (ms < MINUTE) return 'just now';
  if (ms < HOUR) return `${Math.floor(ms / MINUTE)} min ago`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)} h ago`;
  return toDay(date);
};

export const toDuration = (ms) => {
  if (ms == null) return 'None yet';
  if (ms < MINUTE) return 'Under 1m';
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  const minutes = Math.floor((ms % HOUR) / MINUTE);
  if (days) return `${days}d ${hours}h`;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
};

export const plural = (count, word) =>
  `${count} ${word}${count === 1 ? '' : 's'}`;

export const initials = (name) => {
  const [first = '', second] = name.split(/[^a-z0-9]+/i).filter(Boolean);
  return (second ? first[0] + second[0] : first.slice(0, 2)).toUpperCase();
};

export const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1);
