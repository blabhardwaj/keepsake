import { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { analyzeLog, linkIncident, saveIncident } from '../api/api.js';
import Page from '../components/Page.jsx';
import ReportForm from '../components/ReportForm.jsx';
import Results, { Note, Reading } from '../components/Results.jsx';
import { ErrorBanner, LoadingView } from '../components/StateViews.jsx';
import { useAction } from '../hooks/useAction.js';

const START = { rawLog: '', source: 'app log', environment: 'production' };

const useReport = () => {
  const navigate = useNavigate();
  const isMounted = useRef(false);

  useLayoutEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const [fields, setFields] = useState(START);
  const [result, setResult] = useState(null);
  const form = fields;

  const setField = (key, value) => {
    if (key === 'rawLog') setResult(null);
    setFields({ ...fields, [key]: value });
  };
  const analysis = useAction(async () => {
    setResult(null);
    setResult(await analyzeLog(fields));
  });
  const saving = useAction(async (send) => {
    const { _id } = await send();
    if (isMounted.current) navigate(`/incidents/${_id}`, { replace: true });
  });
  const save = (draft) =>
    saving.run(() => saveIncident({ ...form, analysis: draft }));
  const link = (id) => saving.run(() => linkIncident(id, form));
  return { form, setField, result, analysis, saving, save, link };
};

function Outcome({ result, analysis, saving, save, link }) {
  const error = analysis.error ?? saving.error;
  if (analysis.busy) {
    return (
      <div className="card">
        <LoadingView label="Reading the log and looking for past incidents…" />
      </div>
    );
  }
  return (
    <>
      <ErrorBanner error={error} />
      {result && (
        <Results result={result} action={saving} onSave={save} onLink={link} />
      )}
      {!result && !error && (
        <Note
          title="Matches show up here"
          text="You'll see the past incident and its fix, if there is one."
        />
      )}
    </>
  );
}

export default function ReportIncident() {
  const report = useReport();
  const { form, setField, result, analysis, saving } = report;
  const action = { ...analysis, busy: analysis.busy || saving.busy };
  return (
    <Page
      trail={[['Incidents', '/incidents'], ['Report an error']]}
      actions={
        <p className="text-faint text-xs">Nothing is saved until you choose</p>
      }
    >
      <div>
        <h1 className="title-1">Report an error</h1>
        <p className="text-soft mt-1.5 text-[0.9375rem]">
          Paste it once. keepsake checks whether the team has fixed it before.
        </p>
      </div>
      <div className="pair">
        <div className="flex min-w-0 flex-col gap-3.5">
          <ReportForm
            form={form}
            setField={setField}
            action={action}
            hasResult={Boolean(result)}
          />
          {result && !result.matches.exact && !analysis.busy && (
            <Reading analysis={result.analysis} />
          )}
        </div>
        <div aria-live="polite" className="flex min-w-0 flex-col gap-3.5">
          <Outcome {...report} />
        </div>
      </div>
    </Page>
  );
}
