import type { Role, SessionUser } from '../auth.ts';
import { registerMocks } from './registry.ts';

// Who is "signed in" in mock mode. Pick the role with `?mockRole=user|expert|admin|none` on any page address (it is
// remembered) or by setting the localStorage key below; the default is a signed-in `user`. `none` = signed out.
// Dev tool only: this is not the session of the real app (CLAUDE.md "Decisions": the real session is a cookie).
export const MOCK_ROLE_KEY = 'fizyoplan.mockRole';

type MockRole = Role | 'none';
const MOCK_ROLES: readonly string[] = ['user', 'expert', 'admin', 'none'];

function isMockRole(value: string | null): value is MockRole {
  return value !== null && MOCK_ROLES.includes(value);
}

function currentRole(): MockRole {
  const fromQuery = new URLSearchParams(window.location.search).get('mockRole');
  if (isMockRole(fromQuery)) {
    window.localStorage.setItem(MOCK_ROLE_KEY, fromQuery);
    return fromQuery;
  }
  const stored = window.localStorage.getItem(MOCK_ROLE_KEY);
  return isMockRole(stored) ? stored : 'user';
}

const NAMES: Record<Role, { firstName: string; lastName: string }> = {
  user: { firstName: 'Ayşe', lastName: 'Yılmaz' },
  expert: { firstName: 'Deniz', lastName: 'Uçar' },
  admin: { firstName: 'Burak', lastName: 'Tekin' },
};

function mockUser(role: Role): SessionUser {
  return { id: 1, ...NAMES[role], email: `${role}@ornek.com`, role };
}

registerMocks([
  {
    method: 'GET',
    path: '/auth/me',
    respond: () => {
      const role = currentRole();
      if (role === 'none') return { status: 401, body: { code: 'ERR_UNAUTHENTICATED' } };
      return { status: 200, body: { user: mockUser(role) } };
    },
  },
  {
    // Any credentials work in mock mode; the user comes back with the remembered role (a user if signed out)
    method: 'POST',
    path: '/auth/signin',
    respond: () => {
      const role = currentRole();
      const next: Role = role === 'none' ? 'user' : role;
      window.localStorage.setItem(MOCK_ROLE_KEY, next);
      return { status: 200, body: { user: mockUser(next) } };
    },
  },
  {
    method: 'POST',
    path: '/auth/signout',
    respond: () => {
      window.localStorage.setItem(MOCK_ROLE_KEY, 'none');
      return { status: 204 };
    },
  },
]);
