import Icon from './Icon.jsx';

function Step({ number, value, onChange, onRemove, isWrong }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="step-dot">{number}</span>
      <input
        aria-label={`Step ${number}`}
        aria-invalid={isWrong}
        maxLength={500}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field min-h-10"
      />
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove step ${number}`}
          onClick={onRemove}
          className="btn-small size-9 flex-none p-0"
        >
          <Icon name="trash" size={14} />
        </button>
      )}
    </div>
  );
}

export default function StepList({ steps, setSteps, error }) {
  const remove = (index) => () => setSteps(steps.toSpliced(index, 1));
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 font-semibold">Fix steps</legend>
      {steps.map((step, index) => (
        <Step
          key={index}
          number={index + 1}
          value={step}
          isWrong={Boolean(error)}
          onChange={(value) => setSteps(steps.with(index, value))}
          onRemove={steps.length > 1 ? remove(index) : undefined}
        />
      ))}
      {error && <p className="text-xs text-rose-700">{error}</p>}
      {steps.length < 20 && (
        <button
          type="button"
          onClick={() => setSteps([...steps, ''])}
          className="btn-small self-start border-dashed"
        >
          <Icon name="plus" size={14} />
          Add step
        </button>
      )}
    </fieldset>
  );
}
