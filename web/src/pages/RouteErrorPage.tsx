import { ApiError } from '../api/client.ts';
import { ErrorState } from '../components/ErrorState.tsx';
import styles from './RouteErrorPage.module.css';

// Shown by the router when a page throws while rendering: the server-error box, with a way to reload
export function RouteErrorPage() {
  return (
    <main id="main-content" className={styles.page}>
      <ErrorState error={new ApiError(500, 'ERR_INTERNAL')} onRetry={() => window.location.reload()} />
    </main>
  );
}
