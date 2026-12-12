import { changePassword } from '../api/api.js';
import { setAccount } from '../hooks/useAccount.js';
import { useAction } from '../hooks/useAction.js';
import { useForm } from '../hooks/useForm.js';
import { Field } from './Fields.jsx';
import Form from './Form.jsx';

const NEEDED = {
  current: 'Enter your current password.',
  next: 'Choose a new password.',
};

export default function PasswordForm({ title, intro, onDone }) {
  const { values, bind, guard, set } = useForm(
    { current: '', next: '' },
    NEEDED,
  );
  const action = useAction(async () => {
    setAccount(await changePassword(values));
    set('current')('');
    set('next')('');
    onDone?.();
  });
  return (
    <Form
      title={title}
      intro={intro}
      label="Change password"
      action={action}
      onSubmit={guard(action.run)}
    >
      <Field
        label="Current password"
        type="password"
        autoComplete="current-password"
        {...bind('current')}
      />
      <Field
        label="New password"
        type="password"
        hint="At least 8 characters."
        autoComplete="new-password"
        {...bind('next')}
        error={bind('next').error ?? action.fieldError('next')}
      />
    </Form>
  );
}
