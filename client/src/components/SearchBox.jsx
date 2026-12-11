import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

export default function SearchBox({ value = '', onSearch, focusKey }) {
  const input = useRef(null);

  useEffect(() => {
    if (focusKey) input.current.focus();
  }, [focusKey]);

  useEffect(() => {
    input.current.value = value;
  }, [value]);

  const submit = (event) => {
    event.preventDefault();
    onSearch(input.current.value.trim());
  };

  return (
    <form role="search" onSubmit={submit} className="relative w-64 max-w-full">
      <span className="text-faint absolute top-3 left-3.5">
        <Icon name="search" />
      </span>
      <input
        ref={input}
        type="search"
        aria-label="Search incidents"
        placeholder="Search, then press Enter"
        defaultValue={value}
        maxLength={200}
        className="field min-h-10 pl-9"
      />
    </form>
  );
}
