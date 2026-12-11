import { useState } from 'react';
import { plural } from '../utils/format.js';
import { Choice, Field } from './Fields.jsx';
import Form from './Form.jsx';

const SOURCES = [
  ['app log', 'App log'],
  ['kubernetes', 'Kubernetes'],
  ['sentry', 'Sentry'],
  ['cloudwatch', 'CloudWatch'],
];

const PLACES = [
  ['production', 'Production'],
  ['staging', 'Staging'],
  ['development', 'Dev'],
];

const MAX = 20000;

const checkLog = (length) => {
  if (length < 20)
    return "Paste at least 20 characters so there's enough to match on.";
  if (length > MAX)
    return `That's ${plural(length - MAX, 'character')} too many.`;
};

function LogField({ value, onChange, error }) {
  return (
    <>
      <Field
        as="textarea"
        rows={10}
        label="Error, alert or stack trace"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        error={error}
        spellCheck={false}
        className="bg-panel font-mono text-[0.7812rem] leading-relaxed"
      />
      <div className="text-soft -mt-2 flex justify-between gap-3 text-xs">
        <span>Logs are redacted, then sent to Groq for analysis.</span>
        <span className="whitespace-nowrap">
          {value.trim().length.toLocaleString('en')} / 20,000
        </span>
      </div>
    </>
  );
}

function Origin({ form, set }) {
  return (
    <>
      <Choice
        label="Source"
        options={SOURCES}
        value={form.source}
        onChange={set('source')}
      />
      <Choice
        label="Environment"
        options={PLACES}
        value={form.environment}
        onChange={set('environment')}
      />
    </>
  );
}

export default function ReportForm({ form, setField, action, hasResult }) {
  const [isChecked, setChecked] = useState(false);
  const logError = checkLog(form.rawLog.trim().length);
  const nameError = form.reportedBy.trim() ? undefined : 'Enter your name.';
  const show = (error) => (isChecked ? error : undefined);
  const set = (key) => (value) => setField(key, value);

  const submit = () => {
    setChecked(true);
    if (!logError && !nameError) action.run();
  };

  return (
    <Form
      label={hasResult ? 'Analyze again' : 'Analyze'}
      busyLabel="Working…"
      action={{ busy: action.busy }}
      onSubmit={submit}
    >
      <LogField
        value={form.rawLog}
        onChange={set('rawLog')}
        error={show(logError) ?? action.fieldError('rawLog')}
      />
      <Origin form={form} set={set} />
      <Field
        label="Reported by"
        maxLength={80}
        autoComplete="name"
        value={form.reportedBy}
        onChange={(event) => setField('reportedBy', event.target.value)}
        error={show(nameError)}
      />
    </Form>
  );
}
