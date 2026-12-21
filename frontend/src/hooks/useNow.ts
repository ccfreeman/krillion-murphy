import { useEffect, useState } from 'react';

/**
 * Returns Date.now(), refreshed on an interval, but only while a countdown runs.
 * Pass the timestamp the countdown ends at (or null). The interval stops once that time passes,
 * so the rest of the app does not re-render every second when nothing is counting down.
 */
export function useNow(until: number | null, intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (until === null || Date.now() >= until) return;
    // Resync immediately: `now` may be stale from before the countdown started.
    setNow(Date.now());
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= until) clearInterval(id);
    }, intervalMs);
    return () => clearInterval(id);
  }, [until, intervalMs]);

  return now;
}
