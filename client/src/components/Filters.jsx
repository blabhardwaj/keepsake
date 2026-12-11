import { useContext } from 'react';
import { Services } from '../utils/services.js';
import { Choice, SEVERITIES } from './Fields.jsx';
import Icon from './Icon.jsx';
import SearchBox from './SearchBox.jsx';

const STATUSES = [
  ['', 'All'],
  ['open', 'Open'],
  ['resolved', 'Resolved'],
];

const ACTIVE =
  'aria-pressed:border-rose-700 aria-pressed:bg-rose-50 aria-pressed:text-rose-800';

function Picker({ label, value, options, onChange }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="field min-h-10 w-auto max-w-52 font-medium"
    >
      <option value="">{`${label}: all`}</option>
      {options.map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  );
}

function RecurredToggle({ isOn, onChange }) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={() => onChange(isOn ? '' : 'true')}
      className={`btn font-medium ${ACTIVE}`}
    >
      <Icon name="repeat" size={14} />
      Recurred after fix
    </button>
  );
}

export default function Filters({ query, onChange, focusKey }) {
  const names = useContext(Services);
  const get = (key) => query.get(key) ?? '';
  const set = (key) => (value) => onChange({ [key]: value });
  const service = get('service');
  const all = !service || names.includes(service) ? names : [service, ...names];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchBox value={get('q')} onSearch={set('q')} focusKey={focusKey} />
      <Choice
        isHidden
        label="Status"
        options={STATUSES}
        value={get('status')}
        onChange={set('status')}
      />
      <Picker
        label="Service"
        value={service}
        options={all.map((name) => [name, name])}
        onChange={set('service')}
      />
      <Picker
        label="Severity"
        value={get('severity')}
        options={SEVERITIES}
        onChange={set('severity')}
      />
      <RecurredToggle
        isOn={get('recurred') === 'true'}
        onChange={set('recurred')}
      />
    </div>
  );
}
