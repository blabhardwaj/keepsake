export default function Fix({
  fix,
  causeLabel = 'Root cause',
  stepsLabel = 'Fix steps',
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[0.875rem] bg-green-50 p-4 wrap-anywhere">
      <div>
        <h3 className="mb-1 font-sans text-xs text-green-700">{causeLabel}</h3>
        <p className="leading-relaxed whitespace-pre-line">{fix.rootCause}</p>
      </div>
      <div>
        <h3 className="mb-1.5 font-sans text-xs text-green-700">
          {stepsLabel}
        </h3>
        <ol className="flex flex-col gap-1.5">
          {fix.fixSteps.map((step, index) => (
            <li key={index} className="flex items-baseline gap-2.5">
              <span className="step-dot">{index + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
