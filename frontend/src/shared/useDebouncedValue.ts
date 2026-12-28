import { useEffect, useState } from 'react';

/** 입력이 잠시 멈췄을 때만 바뀌는 값. 글자마다 요청하지 않으려고 쓴다. */
export function useDebouncedValue<T>(value: T, delay = 200): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
