import { useEffect, useState } from 'react';

// True once `delayMs` has passed since the component mounted. A skeleton for a load shorter than a second would
// only flicker, so it waits (tasarim-dili.md § 7.21).
export function useDelayedVisible(delayMs: number): boolean {
  const [visible, setVisible] = useState(delayMs <= 0);
  useEffect(() => {
    if (delayMs <= 0) return;
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);
  return visible;
}
