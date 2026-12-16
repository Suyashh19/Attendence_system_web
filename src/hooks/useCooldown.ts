import { useEffect, useState } from 'react';

/** Seconds left before a code can be sent again. `start()` begins a new wait. */
export function useCooldown(seconds = 30): [number, () => void] {
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  return [left, () => setLeft(seconds)];
}
