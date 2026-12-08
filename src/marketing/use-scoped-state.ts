import {useCallback, useState, type Dispatch, type SetStateAction} from 'react';

/** Reset route/prop-dependent UI during render, avoiding a stale frame and effect cascade. */
export function useScopedState<T>(key: string | null, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [state, update] = useState({key, value: initial});
  if (state.key !== key) update({key, value: initial});
  const value = state.key === key ? state.value : initial;
  const setValue: Dispatch<SetStateAction<T>> = useCallback(next => update(previous => ({
    key, value: typeof next === 'function' ? (next as (value: T) => T)(previous.key === key ? previous.value : initial) : next,
  })), [key, initial]);
  return [value, setValue];
}
