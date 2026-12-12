import { toDay, toDayTime } from '../utils/format.js';

const EVENTS = {
  created: ['Created', 'bg-slate-500'],
  linked: ['Variant linked', 'bg-sky-600'],
  resolved: ['Resolved', 'bg-green-600'],
  reopened: ['Reopened', 'bg-yellow-600'],
  split: ['Occurrence split out', 'bg-violet-600'],
  postmortem_saved: ['Postmortem saved', 'bg-pink-600'],
};

export function FixHistory({ incident }) {
  const { resolutions, status, recurred } = incident;
  if (!resolutions.length) return null;
  const isHolding = status === 'resolved' && !recurred;
  const fixes = resolutions.map((fix, index) => ({
    ...fix,
    number: index + 1,
    isHeld: isHolding && index === resolutions.length - 1,
  }));
  return (
    <section className="card-body">
      <h2 className="text-base">Fix history</h2>
      {fixes.toReversed().map(({ number, isHeld, ...fix }) => (
        <div
          key={number}
          className={`flex flex-col gap-2 rounded-[0.875rem] p-3.5 text-[0.8125rem] wrap-anywhere ${isHeld ? 'bg-green-50' : 'bg-rose-50'}`}
        >
          <div className="flex justify-between gap-2 text-xs">
            <span
              className={`font-semibold ${isHeld ? 'text-green-700' : 'text-rose-800'}`}
            >
              {`Fix ${number} · ${isHeld ? 'holding' : "didn't hold"}`}
            </span>
            <span className="text-soft">{`${fix.resolvedBy} · ${toDay(fix.resolvedAt)}`}</span>
          </div>
          <p>{fix.rootCause}</p>
          <ol className="list-decimal pl-4.5 leading-relaxed">
            {fix.fixSteps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}

export function Timeline({ events }) {
  return (
    <section className="card-body">
      <h2 className="text-base">Timeline</h2>
      <ol className="flex flex-col gap-3 text-[0.8125rem]">
        {events.toReversed().map(({ type, at, by, note }, index) => (
          <li key={index} className="flex gap-2.5">
            <span
              className={`mt-1 size-2.5 flex-none rounded-full ${EVENTS[type][1]}`}
            />
            <span className="flex flex-col">
              <span>
                <b className="font-semibold">{EVENTS[type][0]}</b>
                {by && ` by ${by}`}
              </span>
              {note && <span>{note}</span>}
              <span className="text-soft">{toDayTime(at)}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Signatures({ fingerprints }) {
  return (
    <section className="card-body">
      <h2 className="text-base">Signatures</h2>
      <p className="text-soft text-[0.8125rem]">
        Errors with these fingerprints land here.
      </p>
      {fingerprints.map((hash, index) => (
        <code
          key={hash}
          title={hash}
          className="bg-panel rounded-[0.625rem] px-3 py-2 font-mono text-xs"
        >
          {`${hash.slice(0, 10)}…${hash.slice(-4)} · ${index ? 'linked variant' : 'original'}`}
        </code>
      ))}
    </section>
  );
}
