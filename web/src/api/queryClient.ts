import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { isApiError } from './client.ts';
import { sessionQueryKey, type Session } from '../session/session.ts';

const MAX_RETRIES = 2;

// A 4xx answer (wrong input, no permission, not found) will not change on a second try: no retry.
// A connection error or a 5xx gets two more tries; the user can also press "Tekrar dene" (GE-1).
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (isApiError(error) && error.isClientError) return false;
  return failureCount < MAX_RETRIES;
}

// KAPSAM § 4.3 K-2: when the app had a session and any API call answers 401 ERR_UNAUTHENTICATED, the session is
// over (it expired, or an admin ended it). The cache says so; the route guards then send the user to AU-2d.
export function endSessionOnUnauthenticated(client: QueryClient, error: unknown): void {
  if (!isApiError(error) || error.status !== 401 || error.code !== 'ERR_UNAUTHENTICATED') return;
  const session = client.getQueryData<Session>(sessionQueryKey);
  if (!session?.user) return;
  client.setQueryData<Session>(sessionQueryKey, { user: null, endedBy: 'expired' });
}

export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (error) => endSessionOnUnauthenticated(client, error) }),
    mutationCache: new MutationCache({ onError: (error) => endSessionOnUnauthenticated(client, error) }),
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        refetchOnWindowFocus: false,
        staleTime: 30_000,
      },
      mutations: {
        retry: false,
      },
    },
  });
  return client;
}
