import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { getIncident } from '../api/api.js';
import AnalysisCard from '../components/AnalysisCard.jsx';
import DeletePanel from '../components/DeletePanel.jsx';
import EditForm from '../components/EditForm.jsx';
import { FixHistory, Signatures, Timeline } from '../components/History.jsx';
import Icon from '../components/Icon.jsx';
import IncidentHead from '../components/IncidentHead.jsx';
import Occurrences from '../components/Occurrences.jsx';
import Page from '../components/Page.jsx';
import ResolveForm from '../components/ResolveForm.jsx';
import Resolved from '../components/Resolved.jsx';
import { AsyncView } from '../components/StateViews.jsx';
import { useAsync } from '../hooks/useAsync.js';

function PostmortemCard({ incident }) {
  const { _id, status, postmortem } = incident;
  const isReady = status === 'resolved' || postmortem;
  return (
    <section className="card-body">
      <h2 className="text-base">Postmortem</h2>
      <p className="text-soft text-[0.8125rem]">
        {isReady
          ? 'Groq drafts it from recorded facts only. You edit and save it.'
          : 'Available once the incident is resolved. Groq drafts it from recorded facts only.'}
      </p>
      {isReady && (
        <Link
          to={`/incidents/${_id}/postmortem`}
          className="btn-small self-start"
        >
          {postmortem ? 'Open postmortem' : 'Write postmortem'}
        </Link>
      )}
    </section>
  );
}

function Body({ incident, reload }) {
  return (
    <div className="flex flex-wrap items-start gap-4">
      <div className="flex min-w-0 flex-2 basis-115 flex-col gap-3.5">
        {incident.status === 'open' ? (
          <ResolveForm incident={incident} onDone={reload} />
        ) : (
          <Resolved incident={incident} onDone={reload} />
        )}
        <AnalysisCard
          analysis={incident.analysis}
          errorType={incident.errorType}
        />
        <Occurrences
          items={incident.occurrences}
          total={incident.occurrenceCount}
          incidentId={incident._id}
        />
      </div>
      <div className="flex min-w-0 flex-1 basis-70 flex-col gap-3.5">
        <FixHistory incident={incident} />
        <Timeline events={incident.events} />
        <Signatures fingerprints={incident.fingerprints} />
        <PostmortemCard incident={incident} />
      </div>
    </div>
  );
}

function Actions({ onOpen }) {
  return (
    <>
      <button
        type="button"
        onClick={() => onOpen('edit')}
        className="btn-small"
      >
        Edit details
      </button>
      <button
        type="button"
        aria-label="Delete incident"
        onClick={() => onOpen('delete')}
        className="btn-small size-9 p-0 text-red-700"
      >
        <Icon name="trash" />
      </button>
    </>
  );
}

function Detail({ id }) {
  const state = useAsync(() => getIncident(id), [id]);
  const [panel, setPanel] = useState(null);
  const close = () => setPanel(null);
  const finish = () => {
    close();
    state.reload();
  };
  const trail = [
    ['Incidents', '/incidents'],
    [state.data?.title ?? 'Incident'],
  ];
  return (
    <Page trail={trail} actions={state.data && <Actions onOpen={setPanel} />}>
      <AsyncView state={state}>
        {(incident) => (
          <>
            <IncidentHead incident={incident} />
            {panel === 'edit' && (
              <EditForm incident={incident} onDone={finish} onCancel={close} />
            )}
            {panel === 'delete' && (
              <DeletePanel incident={incident} onCancel={close} />
            )}
            <Body incident={incident} reload={state.reload} />
          </>
        )}
      </AsyncView>
    </Page>
  );
}

export default function IncidentDetail() {
  const { id } = useParams();
  return <Detail key={id} id={id} />;
}
