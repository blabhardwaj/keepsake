import { plural, toUtcDay } from '../utils/format.js';
import { useColor } from '../utils/services.js';

const LENGTH = 2 * Math.PI * 70;
const MAX_SLICES = 6;

const addUp = (items) => items.reduce((sum, { count }) => sum + count, 0);

const toSlices = (services, colorOf) => {
  const rest = addUp(services.slice(MAX_SLICES));
  const all = services
    .slice(0, MAX_SLICES)
    .map((item) => ({ ...item, color: colorOf(item.service) }));
  if (rest) all.push({ service: 'others', count: rest, color: '#A1A1AA' });
  return all.map((slice, index) => ({
    ...slice,
    before: addUp(all.slice(0, index)),
  }));
};

function Ring({ slices, total }) {
  const gap = slices.length > 1 ? 2 : 0;
  const scale = LENGTH / total;
  return (
    <svg viewBox="0 0 200 200" className="w-full max-w-50" aria-hidden="true">
      <g transform="rotate(-90 100 100)" fill="none" strokeWidth="22">
        {slices.map(({ service, count, color, before }) => (
          <circle
            key={service}
            cx="100"
            cy="100"
            r="70"
            stroke={color}
            strokeDasharray={`${count * scale - gap} ${LENGTH}`}
            strokeDashoffset={-before * scale}
          />
        ))}
      </g>
      <g textAnchor="middle">
        <text
          x="100"
          y="104"
          className="font-display text-[34px] font-semibold"
        >
          {total}
        </text>
        <text x="100" y="124" className="fill-soft text-[13px]">
          {total === 1 ? 'incident' : 'incidents'}
        </text>
      </g>
    </svg>
  );
}

export function ServiceDonut({ services }) {
  const slices = toSlices(services, useColor());
  return (
    <div className="flex flex-wrap items-center justify-center gap-7 py-2">
      <Ring slices={slices} total={addUp(services)} />
      <ul className="grid gap-2 text-[0.8125rem]">
        {slices.map(({ service, count, color }) => (
          <li key={service} className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-[0.1875rem]"
              style={{ background: color }}
            />
            <span className="w-28 truncate">{service}</span>
            <b className="font-semibold">{count}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

const toPoints = (daily, peak) =>
  daily.map(({ date, count }, index) => ({
    date,
    count,
    x: (index * 100) / Math.max(1, daily.length - 1),
    y: 100 - (count / Math.max(1, peak)) * 100,
  }));

function Peak({ point }) {
  if (!point.count) return null;
  const { x, y, count } = point;
  return (
    <span
      className="border-brand absolute size-2.5 -translate-1/2 rounded-full border-2 bg-white"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      <b className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-xs font-semibold">
        {count}
      </b>
    </span>
  );
}

function Plot({ line }) {
  const path = { vectorEffect: 'non-scaling-stroke', fill: 'none' };
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-0 size-full overflow-visible"
    >
      <path d="M0 0H100M0 50H100M0 100H100" className="stroke-hair" {...path} />
      <path d={`M${line}L100 100L0 100Z`} className="fill-brand/10" />
      <path
        d={`M${line}`}
        className="stroke-brand"
        strokeWidth="2.5"
        strokeLinejoin="round"
        {...path}
      />
    </svg>
  );
}

export function DailyChart({ daily }) {
  const peak = Math.max(...daily.map(({ count }) => count));
  const points = toPoints(daily, peak);
  const top = points.find(({ count }) => count === peak);
  const middle = points[Math.floor(points.length / 2)];
  const label = peak
    ? `${plural(peak, 'occurrence')} on the busiest day, ${toUtcDay(top.date)}`
    : 'No occurrences in this period';
  return (
    <div role="img" aria-label={label} className="px-3 pt-6">
      <div className="relative h-40">
        <Plot line={points.map(({ x, y }) => `${x} ${y}`).join('L')} />
        <Peak point={top} />
      </div>
      <div className="text-faint relative mt-2.5 flex justify-between text-[0.6875rem]">
        <span>{toUtcDay(daily[0].date)}</span>
        <span
          className="absolute -translate-x-1/2"
          style={{ left: `${middle.x}%` }}
        >
          {toUtcDay(middle.date)}
        </span>
        <span>{toUtcDay(daily.at(-1).date)}</span>
      </div>
    </div>
  );
}
