import { QueryClient } from '@tanstack/react-query';
import { isApiError } from './client.ts';

const MAX_RETRIES = 2;

// A 4xx answer (wrong input, no permission, not found) will not change on a second try: no retry.
// A connection error or a 5xx gets two more tries; the user can also press "Tekrar dene" (GE-1).
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (isApiError(error) && error.isClientError) return false;
  return failureCount < MAX_RETRIES;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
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
}
