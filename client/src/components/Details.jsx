import { Choice, Field, SEVERITIES } from './Fields.jsx';

export const NEEDED = {
  title: 'Give it a title.',
  service: 'Say which service broke.',
};

export function Details({ form, titleHint, children }) {
  const { values, set, bind } = form;
  return (
    <>
      <Field
        label="Title"
        maxLength={120}
        hint={titleHint}
        {...bind('title')}
      />
      <div className="fields">
        <Field label="Service" maxLength={80} {...bind('service')} />
        {children}
      </div>
      <Choice
        label="Severity"
        options={SEVERITIES}
        value={values.severity}
        onChange={set('severity')}
      />
    </>
  );
}
