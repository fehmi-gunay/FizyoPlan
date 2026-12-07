import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import { Card } from '../components/Card.tsx';
import { ErrorState } from '../components/ErrorState.tsx';
import { PageSkeleton } from '../components/Skeleton.tsx';
import { tr } from '../strings/tr.ts';
import styles from './HomePage.module.css';

// TEMPORARY home page (İP-06): keeps the skeleton's /api/health check so the web -> /api -> database path stays
// visible until TD-1 "Bugün" replaces it in İP-12b.
export function HomePage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => api.get<unknown>('/health', signal),
  });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{tr.appName}</h1>
      {health.isPending ? <PageSkeleton /> : null}
      {health.isError ? <ErrorState error={health.error} onRetry={() => void health.refetch()} /> : null}
      {health.isSuccess ? (
        <Card>
          <p role="status">{tr.health.ok}</p>
        </Card>
      ) : null}
    </div>
  );
}
