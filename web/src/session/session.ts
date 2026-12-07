import type { SessionUser } from '../api/auth.ts';

// The session lives in the TanStack Query cache under this key. The httpOnly cookie is never read by the web;
// `GET /api/auth/me` tells who is signed in (CLAUDE.md "Decisions").
export const sessionQueryKey = ['session'] as const;

// How a session without a user ended: decides what the sign-in page shows
//  - 'expired': the app had a session and an API call answered 401 (AU-2d "Oturum doldu")
//  - 'signout': the user pressed "Çıkış yap" (no "return to this page")
export type SessionEnd = 'expired' | 'signout';

export interface Session {
  user: SessionUser | null;
  endedBy?: SessionEnd;
}

// The e-mail typed at the last sign-in or sign-up, kept in memory only, to prefill AU-2d. A reload forgets it.
let lastEmail = '';
export const lastEmailMemory = {
  get: () => lastEmail,
  set: (value: string) => {
    lastEmail = value;
  },
};
