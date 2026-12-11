import { IconTile, SeverityBadge } from './Badges.jsx';

function Points({ title, items }) {
  if (!items?.length) return null;
  return (
    <div className="min-w-0">
      <h3 className="text-soft mb-1.5 font-sans text-xs">{title}</h3>
      <ul className="list-disc pl-4 leading-relaxed wrap-anywhere text-zinc-800">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export default function AnalysisCard({ analysis, severity, errorType }) {
  const isFallback = analysis?.aiStatus !== 'ok';
  return (
    <section className="card-body">
      <div className="flex flex-wrap items-center gap-2">
        <IconTile name="spark" className="bg-pink-100 text-pink-700" />
        <h2 className="text-base">{isFallback ? 'Summary' : 'AI analysis'}</h2>
        <span className="ml-auto flex gap-1.5">
          {severity && <SeverityBadge value={severity} />}
          {errorType && (
            <span className="pill bg-ground font-mono">{errorType}</span>
          )}
        </span>
      </div>
      <p className="leading-relaxed wrap-anywhere">
        {analysis?.summary || 'No summary was recorded for this incident.'}
      </p>
      <div className="fields">
        <Points title="Likely causes" items={analysis?.likelyCauses} />
        <Points title="Checks to run" items={analysis?.suggestedChecks} />
      </div>
    </section>
  );
}
