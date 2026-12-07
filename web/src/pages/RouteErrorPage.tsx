import { ApiError } from '../api/client.ts';
import { ErrorState } from '../components/ErrorState.tsx';
import styles from './RouteErrorPage.module.css';

// Shown by the router in place of a page that threw while rendering: the GE-1 server-error box, the shell stays
// (tasarim-dili.md § 7.21, ekranlar.md § 1.4)
export function RouteErrorPage() {
  return (
    <div className={styles.page}>
      <ErrorState error={new ApiError(500, 'ERR_INTERNAL')} onRetry={() => window.location.reload()} />
    </div>
  );
}

// Last resort when the shell itself crashed: the same box on a bare page
export function RootErrorPage() {
  return (
    <main id="main-content">
      <RouteErrorPage />
    </main>
  );
}
