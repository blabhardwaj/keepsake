import { editIncident } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import { useForm } from '../hooks/useForm.js';
import { Details, NEEDED } from './Details.jsx';
import Form from './Form.jsx';

export default function EditForm({ incident, onDone, onCancel }) {
  const { title, service, severity } = incident;
  const form = useForm({ title, service, severity }, NEEDED);
  const action = useAction(async () => {
    await editIncident(incident._id, form.values);
    onDone();
  });
  const cancel = (
    <button type="button" onClick={onCancel} className="btn">
      Cancel
    </button>
  );
  return (
    <Form
      title="Edit details"
      label="Save changes"
      action={action}
      onSubmit={form.guard(action.run)}
      extra={cancel}
    >
      <Details form={form} />
    </Form>
  );
}
