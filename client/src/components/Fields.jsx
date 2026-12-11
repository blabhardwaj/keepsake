import { useId } from 'react';

export function Field({
  label,
  hint,
  error,
  as: Tag = 'input',
  className,
  ...props
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <Tag
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={note && `${id}-note`}
        className={`${Tag === 'textarea' ? 'area' : 'field min-h-10'} ${className ?? ''}`}
        {...props}
      />
      {note && (
        <p
          id={`${id}-note`}
          className={`text-xs ${error ? 'text-rose-700' : 'text-soft'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}

export function Choice({ label, options, value, onChange, isHidden }) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className={isHidden ? 'sr-only' : 'mb-2 font-semibold'}>
        {label}
      </legend>
      <div className="bg-ground inline-flex max-w-full flex-wrap gap-1 rounded-full p-1">
        {options.map(([key, text]) => (
          <label
            key={key}
            className="text-soft has-checked:text-ink has-focus-visible:outline-brand inline-flex min-h-8 cursor-pointer items-center rounded-full px-3.5 font-medium outline-offset-2 transition-colors has-checked:bg-white has-checked:shadow-xs has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === key}
              onChange={() => onChange(key)}
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const SEVERITIES = [
  ['low', 'Low'],
  ['medium', 'Medium'],
  ['high', 'High'],
  ['critical', 'Critical'],
];
