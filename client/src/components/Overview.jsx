import { Link } from 'react-router';
import { toDuration } from '../utils/format.js';
import { IconTile } from './Badges.jsx';
import Icon from './Icon.jsx';

const GLOWS = {
  blue: 'from-blue-300/60',
  green: 'from-green-300/60',
  pink: 'from-rose-300/60',
  yellow: 'from-yellow-300/60',
};

function Tile({ icon, value, label, glow }) {
  return (
    <div
      className={`card bg-radial-[at_100%_0%] to-white to-55% p-4.5 ${GLOWS[glow]}`}
    >
      <span className="border-line inline-flex size-7.5 items-center justify-center rounded-full border bg-white/85">
        <Icon name={icon} />
      </span>
      <p className="font-display mt-3 text-[1.75rem] font-semibold">{value}</p>
      <p className="text-soft text-[0.8125rem]">{label}</p>
    </div>
  );
}

export function StatTiles({ stats }) {
  return (
    <div className="tiles">
      <Tile
        icon="alert"
        glow="blue"
        value={stats.open}
        label="Open incidents"
      />
      <Tile icon="check" glow="green" value={stats.resolved} label="Resolved" />
      <Tile
        icon="siren"
        glow="blue"
        value={stats.occurrences}
        label="Total occurrences"
      />
      <Tile
        icon="repeat"
        glow="pink"
        value={stats.recurredCount}
        label="Recurred after a fix"
      />
      <Tile
        icon="clock"
        glow="yellow"
        value={toDuration(stats.firstFixMs)}
        label="Mean time to first fix"
      />
    </div>
  );
}

export function RecurredList({ items }) {
  return (
    <section className="card-body flex-1 basis-70">
      <div className="flex items-center gap-2">
        <IconTile name="repeat" className="bg-rose-100 text-rose-700" />
        <h2 className="text-base">Recurred after a fix</h2>
      </div>
      <p className="text-soft text-[0.8125rem]">
        {items.length
          ? "The last fix didn't hold. Find the real root cause."
          : 'Every recorded fix has held so far.'}
      </p>
      {items.map(({ _id, title, fixCount }) => (
        <Link
          key={_id}
          to={`/incidents/${_id}`}
          className="flex items-center justify-between gap-2.5 rounded-xl bg-rose-50 px-3 py-2.5 hover:bg-rose-100"
        >
          <span className="font-medium">{title}</span>
          <span className="text-xs whitespace-nowrap text-rose-800">
            {fixCount === 1 ? '1 fix' : `${fixCount} fixes`}
          </span>
        </Link>
      ))}
    </section>
  );
}
