import { ErrorBanner } from './StateViews.jsx';

export default function Form({
  title,
  intro,
  action,
  label,
  busyLabel = 'Saving…',
  onSubmit,
  extra,
  children,
}) {
  const submit = (event) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <form onSubmit={submit} noValidate className="card min-w-0 p-5">
      <fieldset disabled={action.busy} className="flex min-w-0 flex-col gap-4">
        {title && <h2 className="text-lg">{title}</h2>}
        {intro && <p className="text-soft -mt-3 text-[0.8125rem]">{intro}</p>}
        {children}
        <ErrorBanner error={action.error} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn-dark min-h-11 flex-1">
            {action.busy ? busyLabel : label}
          </button>
          {extra}
        </div>
      </fieldset>
    </form>
  );
}
