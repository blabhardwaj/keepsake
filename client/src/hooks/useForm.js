import { useState } from 'react';

const isFilled = (value) => Boolean([value].flat().join('').trim());

export const useForm = (initial, required) => {
  const [values, setValues] = useState(initial);
  const [isChecked, setChecked] = useState(false);

  const set = (key) => (value) =>
    setValues((old) => ({ ...old, [key]: value }));
  const check = (key) =>
    isChecked && required[key] && !isFilled(values[key])
      ? required[key]
      : undefined;
  const bind = (key) => ({
    value: values[key],
    onChange: (event) => set(key)(event.target.value),
    error: check(key),
  });
  const guard = (action) => () => {
    setChecked(true);
    if (Object.keys(required).every((key) => isFilled(values[key]))) action();
  };
  return { values, set, check, bind, guard };
};
