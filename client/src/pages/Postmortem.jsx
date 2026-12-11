import { useParams } from 'react-router';
import { getIncident } from '../api/api.js';
import IncidentHead from '../components/IncidentHead.jsx';
import Page from '../components/Page.jsx';
import PostmortemEditor from '../components/PostmortemEditor.jsx';
import { AsyncView } from '../components/StateViews.jsx';
import { useAsync } from '../hooks/useAsync.js';

export default function Postmortem() {
  const { id } = useParams();
  const state = useAsync(() => getIncident(id), [id]);
  const trail = [
    ['Incidents', '/incidents'],
    [state.data?.title ?? 'Incident', `/incidents/${id}`],
    ['Postmortem'],
  ];
  return (
    <Page trail={trail}>
      <AsyncView state={state}>
        {(incident) => (
          <>
            <IncidentHead incident={incident} prefix="Postmortem: " />
            <PostmortemEditor key={incident._id} incident={incident} />
          </>
        )}
      </AsyncView>
    </Page>
  );
}
