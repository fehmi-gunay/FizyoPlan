import type { SessionUser } from '../api/auth.ts';
import { panelHome, paths } from '../routes.ts';

// The first page of each role after sign-in (ekranlar.md § 3.1, KAPSAM § 9.3)
export function homeFor(user: SessionUser): string {
  return user.role === 'user' ? paths.today : panelHome(user.role);
}

// What the router keeps in the location state of a redirect to /giris
export interface SignInState {
  // The page the user was on: sign-in returns there
  from?: string;
  // AU-2d: the session ran out while the user was in the app
  expired?: boolean;
}

function isSignInState(value: unknown): value is SignInState {
  return typeof value === 'object' && value !== null;
}

const AUTH_PATHS: readonly string[] = [paths.signIn, paths.signUp];

// A remembered page is used only if it is an address inside this app and not a sign-in page itself
function isSafeFrom(from: unknown): from is string {
  if (typeof from !== 'string') return false;
  if (!from.startsWith('/') || from.startsWith('//') || from.includes('\\')) return false;
  const pathname = from.split(/[?#]/)[0] ?? '';
  return !AUTH_PATHS.includes(pathname);
}

export function readSignInState(state: unknown): SignInState {
  if (!isSignInState(state)) return {};
  return { from: isSafeFrom(state.from) ? state.from : undefined, expired: state.expired === true };
}

// Where a user goes after signing in: the remembered page if their role may open it, else their home.
// The server decides what a role may open (K-2); the guards show GE-2 on a wrong guess, so a stale `from` is harmless.
export function destinationAfterSignIn(user: SessionUser, state: unknown): string {
  const { from } = readSignInState(state);
  if (!from) return homeFor(user);
  const isPanelAddress = from === paths.panel.root || from.startsWith(`${paths.panel.root}/`);
  if (user.role === 'user') return isPanelAddress ? paths.today : from;
  return isPanelAddress ? from : homeFor(user);
}
