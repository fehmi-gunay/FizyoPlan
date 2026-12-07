import { useQuery } from '@tanstack/react-query';
import { fetchMe } from '../api/auth.ts';
import { sessionQueryKey, type Session } from './session.ts';

// Who is signed in. Loaded once (`staleTime: Infinity`): sign-in, sign-out and an expired session (a 401 on any
// API call, see api/queryClient.ts) write the cache, so no timer or window focus asks the server again.
export function useSession() {
  return useQuery<Session>({
    queryKey: sessionQueryKey,
    queryFn: async ({ signal }) => ({ user: await fetchMe(signal) }),
    staleTime: Infinity,
  });
}
