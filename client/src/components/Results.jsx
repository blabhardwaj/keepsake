import AnalysisCard from './AnalysisCard.jsx';
import Icon from './Icon.jsx';
import { ExactCard, SimilarCard } from './MatchCard.jsx';
import NewIncident from './NewIncident.jsx';

const NEW =
  'No past incident has this signature, and nothing similar came up. This looks new.';
const NO_AI =
  'No past incident has this signature, and words from the log found nothing similar.';

function FallbackBanner() {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-2xl border border-yellow-300 bg-yellow-50 px-4 py-3.5 text-yellow-900"
    >
      <Icon name="info" size={18} />
      <p className="leading-normal">
        <strong className="font-semibold">
          AI analysis unavailable; fill in the details yourself.
        </strong>{' '}
        Exact matching still works, because it doesn&apos;t use AI.
      </p>
    </div>
  );
}

export function Note({ title, text }) {
  return (
    <div className="card flex items-center gap-3 px-4.5 py-4">
      <span className="bg-ground text-soft inline-flex size-8 flex-none items-center justify-center rounded-[0.625rem]">
        <Icon name="search" size={16} />
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-soft text-[0.8125rem]">{text}</p>
      </div>
    </div>
  );
}

function NoExact({ similar, analysis, action, onSave, onLink }) {
  const isFallback = analysis.aiStatus === 'fallback';
  return (
    <>
      {similar.length > 0 ? (
        <SimilarCard matches={similar} busy={action.busy} onLink={onLink} />
      ) : (
        <Note title="No match found" text={isFallback ? NO_AI : NEW} />
      )}
      <NewIncident analysis={analysis} action={action} onSave={onSave} />
    </>
  );
}

export function Reading({ analysis }) {
  if (analysis.aiStatus === 'fallback') return <FallbackBanner />;
  return (
    <AnalysisCard
      analysis={analysis}
      severity={analysis.severity}
      errorType={analysis.errorType}
    />
  );
}

export default function Results({ result, action, onSave, onLink }) {
  const { analysis, matches } = result;
  const { exact, similar } = matches;
  const isFallback = analysis.aiStatus === 'fallback';
  return (
    <>
      {exact && isFallback && <Reading analysis={analysis} />}
      {exact && (
        <ExactCard
          match={exact}
          busy={action.busy}
          onLog={() => onSave(analysis)}
        />
      )}
      {exact && !isFallback && <Reading analysis={analysis} />}
      {!exact && (
        <NoExact
          similar={similar}
          analysis={analysis}
          action={action}
          onSave={onSave}
          onLink={onLink}
        />
      )}
    </>
  );
}
