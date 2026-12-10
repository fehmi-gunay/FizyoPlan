import type { Role, SessionUser } from '../auth.ts';
import { MOCK_ROLE_KEY } from './auth.ts';
import { registerMocks } from './registry.ts';

// Mocks of the "password-reset" area (docs/api/password-reset.md). Every state is reachable by what you type:
//
// POST /password-reset/request (AU-3, and "Kodu yeniden gönder" on AU-4)
//   email starting with "ratelimit"  -> 429 ERR_RATE_LIMITED (AU-3c)
//   email starting with "server"     -> 500 (GE-1c box)
//   any other valid address          -> 200 { resendAfterSeconds: 60 } (also for "unknown" accounts, K-23)
// POST /password-reset/confirm (AU-4)
//   code 000000                      -> 400 ERR_RESET_CODE_WRONG (AU-4b)
//   code 999999                      -> 400 ERR_RESET_CODE_INVALID (AU-4c)
//   code 111111                      -> 429 ERR_RATE_LIMITED
//   code 222222                      -> 500 (GE-1c box)
//   any other 6 digits               -> 200 and signed in; the role follows the email: "expert…" / "admin…" /
//                                       otherwise user (KAPSAM § 9.3: Bugün, XP-1, AD-1)
// A connection error (GE-1b) cannot be mocked: stop the dev server's mock mode or go offline in the browser tools.

const NAMES: Record<Role, { firstName: string; lastName: string }> = {
  user: { firstName: 'Ayşe', lastName: 'Yılmaz' },
  expert: { firstName: 'Deniz', lastName: 'Uçar' },
  admin: { firstName: 'Burak', lastName: 'Tekin' },
};

function roleFor(email: string): Role {
  if (email.startsWith('expert')) return 'expert';
  if (email.startsWith('admin')) return 'admin';
  return 'user';
}

function emailOf(body: unknown): string {
  const email = (body as { email?: unknown } | null)?.email;
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

registerMocks([
  {
    method: 'POST',
    path: '/password-reset/request',
    respond: ({ body }) => {
      const email = emailOf(body);
      if (email.startsWith('ratelimit')) return { status: 429, body: { code: 'ERR_RATE_LIMITED' } };
      if (email.startsWith('server')) return { status: 500, body: { code: 'ERR_INTERNAL' } };
      return { status: 200, body: { resendAfterSeconds: 60 } };
    },
  },
  {
    method: 'POST',
    path: '/password-reset/confirm',
    respond: ({ body }) => {
      const code = (body as { code?: unknown } | null)?.code;
      if (code === '000000') return { status: 400, body: { code: 'ERR_RESET_CODE_WRONG' } };
      if (code === '999999') return { status: 400, body: { code: 'ERR_RESET_CODE_INVALID' } };
      if (code === '111111') return { status: 429, body: { code: 'ERR_RATE_LIMITED' } };
      if (code === '222222') return { status: 500, body: { code: 'ERR_INTERNAL' } };
      const email = emailOf(body);
      const role = roleFor(email);
      // The mock "session" now matches the user, like the real cookie would
      window.localStorage.setItem(MOCK_ROLE_KEY, role);
      const user: SessionUser = { id: 1, ...NAMES[role], email, role };
      return { status: 200, body: { user } };
    },
  },
]);
