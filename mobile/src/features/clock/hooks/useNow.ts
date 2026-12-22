import { useEffect, useState } from 'react';

/** Re-renders every `intervalMs` while `isActive` (drives the live timers). */
export function useNow(isActive: boolean, intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!isActive) return;
    const tick = (): void => setNow(new Date());
    // First tick on the next macrotask (not synchronously in the effect), then every interval.
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [isActive, intervalMs]);
  return now;
}
