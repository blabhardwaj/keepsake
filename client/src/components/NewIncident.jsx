import { useForm } from '../hooks/useForm.js';
import { Details, NEEDED } from './Details.jsx';
import { Field } from './Fields.jsx';
import Form from './Form.jsx';

const HINT = 'Taken from the first error line. Make it clearer if you can.';

export default function NewIncident({ analysis, action, onSave }) {
  const form = useForm(analysis, NEEDED);
  const hint = analysis.aiStatus === 'fallback' ? HINT : undefined;
  return (
    <Form
      title="New incident"
      label="Save as new incident"
      action={{ busy: action.busy }}
      onSubmit={form.guard(() => onSave(form.values))}
    >
      <Details form={form} titleHint={hint}>
        <Field label="Error type" maxLength={80} {...form.bind('errorType')} />
      </Details>
      <Field
        as="textarea"
        rows={3}
        label="Summary (optional)"
        maxLength={600}
        placeholder="What happened, in a sentence or two"
        {...form.bind('summary')}
      />
    </Form>
  );
}
