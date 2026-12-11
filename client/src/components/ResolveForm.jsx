import { resolve } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import { useForm } from '../hooks/useForm.js';
import { useName } from '../hooks/useName.js';
import { toDay } from '../utils/format.js';
import { Field } from './Fields.jsx';
import Form from './Form.jsx';
import StepList from './StepList.jsx';

const FIRST =
  'Record what went wrong and what fixed it, so the next person finds it.';

const toIntro = (fix) =>
  fix
    ? `The fix from ${toDay(fix.resolvedAt)} didn't hold. Record what you changed this time; the old fix stays in the history.`
    : FIRST;

const NEEDED = {
  rootCause: 'Say what caused it.',
  fixSteps: 'Add at least one fix step.',
  resolvedBy: 'Enter your name.',
};

export default function ResolveForm({ incident, onDone }) {
  const [name, setName] = useName();
  const form = useForm(
    { rootCause: '', fixSteps: [''], resolvedBy: name },
    NEEDED,
  );
  const { values, set, check, bind, guard } = form;
  const action = useAction(async () => {
    const fixSteps = values.fixSteps.filter((step) => step.trim());
    await resolve(incident._id, { ...values, fixSteps });
    setName(values.resolvedBy);
    onDone();
  });
  return (
    <Form
      title="Resolve this incident"
      intro={toIntro(incident.resolutions.at(-1))}
      label="Mark resolved"
      action={action}
      onSubmit={guard(action.run)}
    >
      <Field
        as="textarea"
        rows={3}
        label="Root cause"
        maxLength={2000}
        {...bind('rootCause')}
      />
      <StepList
        steps={values.fixSteps}
        setSteps={set('fixSteps')}
        error={check('fixSteps')}
      />
      <Field label="Resolved by" maxLength={80} {...bind('resolvedBy')} />
    </Form>
  );
}
