import { useEffect, useState } from 'react';
import { tr } from './strings/tr.ts';

type HealthState = 'checking' | 'ok' | 'error';

// Skeleton page (İP-04): proves the web → /api → database path. The app shell replaces it in İP-06.
export default function App() {
  const [health, setHealth] = useState<HealthState>('checking');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/health', { signal: controller.signal })
      .then((res) => setHealth(res.ok ? 'ok' : 'error'))
      .catch(() => {
        if (!controller.signal.aborted) setHealth('error');
      });
    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>{tr.appName}</h1>
      <p role="status">{tr.health[health]}</p>
    </main>
  );
}
