import { useState } from 'react';
import { logIn, signUp } from '../api/api.js';
import { setAccount } from '../hooks/useAccount.js';
import { useAction } from '../hooks/useAction.js';
import { useForm } from '../hooks/useForm.js';
import { Field } from './Fields.jsx';
import Form from './Form.jsx';

const LOGIN = { email: 'Enter your email.', password: 'Enter your password.' };
const SIGNUP = { ...LOGIN, name: 'Enter your name.' };
const START = { email: '', password: '', name: '', invite: '', team: '' };

const toBody = ({ invite, team, ...values }, isNew) => {
  if (!isNew) return { email: values.email, password: values.password };
  const join = invite.trim();
  return {
    ...values,
    ...(join ? { invite: join } : { team: team.trim() || undefined }),
  };
};

function NewFields({ bind, values }) {
  return (
    <>
      <Field
        label="Your name"
        autoComplete="name"
        maxLength={80}
        {...bind('name')}
      />
      <Field
        label="Invite code"
        hint="From your team's owner. Leave it empty to start a new team."
        {...bind('invite')}
      />
      {!values.invite.trim() && (
        <Field
          label="Team name"
          hint="Optional."
          maxLength={80}
          {...bind('team')}
        />
      )}
    </>
  );
}

export default function AuthForm() {
  const [isNew, setNew] = useState(false);
  const { values, bind, guard } = useForm(START, isNew ? SIGNUP : LOGIN);
  const action = useAction(async () => {
    const send = isNew ? signUp : logIn;
    setAccount(await send(toBody(values, isNew)));
  });
  const swap = (
    <button type="button" onClick={() => setNew(!isNew)} className="btn">
      {isNew ? 'I have an account' : 'Create an account'}
    </button>
  );
  return (
    <Form
      title={isNew ? 'Create your account' : 'Log in to keepsake'}
      label={isNew ? 'Create account' : 'Log in'}
      busyLabel="Checking…"
      action={action}
      onSubmit={guard(action.run)}
      extra={swap}
    >
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        {...bind('email')}
      />
      <Field
        label="Password"
        type="password"
        hint={isNew ? 'At least 8 characters.' : undefined}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        {...bind('password')}
        error={bind('password').error ?? action.fieldError('password')}
      />
      {isNew && <NewFields bind={bind} values={values} />}
    </Form>
  );
}
