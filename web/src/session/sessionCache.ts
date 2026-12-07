import type { QueryClient } from '@tanstack/react-query';
import type { SessionUser } from '../api/auth.ts';
import { sessionQueryKey, type Session, type SessionEnd } from './session.ts';

// The one place where "who is signed in" changes. Whatever the cache holds belongs to the previous user, so every
// other query is dropped with it (health data must not outlive the session on a shared computer).
function setSession(client: QueryClient, session: Session): void {
  // The session first: the pages that read the old data unmount with this update
  client.setQueryData<Session>(sessionQueryKey, session);
  client.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionQueryKey[0] });
}

export function startSession(client: QueryClient, user: SessionUser): void {
  setSession(client, { user });
}

export function endSession(client: QueryClient, endedBy: SessionEnd, endedUser?: SessionUser | null): void {
  setSession(client, {
    user: null,
    endedBy,
    endedEmail: endedBy === 'expired' ? endedUser?.email : undefined,
  });
}
