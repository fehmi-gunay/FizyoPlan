import type { ReactNode } from 'react';
import { matchPath, Navigate, Outlet, useLocation } from 'react-router';
import type { Role } from '../api/auth.ts';
import { ErrorState } from '../components/ErrorState.tsx';
import { PageSkeleton } from '../components/Skeleton.tsx';
import { NoPermissionPage } from '../pages/GeErrorPages.tsx';
import { paths } from '../routes.ts';
import { PanelShell } from '../shell/PanelShell.tsx';
import { UserShell } from '../shell/UserShell.tsx';
import { destinationAfterSignIn, homeFor, type SignInState } from './destination.ts';
import styles from './guards.module.css';
import { tr } from '../strings/tr.ts';
import { useSession } from './useSession.ts';

// While the session is not known (loading or failed) the role is unknown too, so the page is drawn in the signed-out
// user shell: top bar and K-28 strip stay (ekranlar.md § 1.4, § 12.2). Panel addresses have no strip: a bar with
// the logo only.
function Bare({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const inPanel = pathname === paths.panel.root || pathname.startsWith(`${paths.panel.root}/`);
  if (!inPanel) return <UserShell signedIn={false}>{children}</UserShell>;
  return (
    <>
      <header className={styles.panelBar}>
        <span className={styles.panelLogo}>{tr.appName}</span>
      </header>
      <main id="main-content" tabIndex={-1} className={styles.bare}>
        {children}
      </main>
    </>
  );
}

// Route guard for a group of pages (KAPSAM § 4.3 K-2; the server checks every request again):
//  - nobody signed in → /giris, remembering the page (and "Oturum doldu" if the session ran out)
//  - a role outside `allow` → GE-2 "izin yok" in that role's own shell (ekranlar.md § 12.1, § 13)
//  - `nested`: the guard sits inside a shell that is already drawn (admin-only pages in the panel), so only the
//    GE-2 block is returned
export function RequireRole({ allow, nested }: { allow: readonly Role[]; nested?: boolean }) {
  const session = useSession();
  const location = useLocation();

  if (session.isPending) {
    return (
      <Bare>
        <PageSkeleton />
      </Bare>
    );
  }
  if (session.isError) {
    return (
      <Bare>
        <ErrorState error={session.error} onRetry={() => void session.refetch()} />
      </Bare>
    );
  }

  const { user, endedBy } = session.data;
  if (!user) {
    const state: SignInState =
      endedBy === 'signout' ? {} : { from: `${location.pathname}${location.search}${location.hash}`, expired: endedBy === 'expired' };
    return <Navigate to={paths.signIn} replace state={state} />;
  }
  // K-24: a temporary password must be replaced first; every panel address leads to AU-5 until then
  if (user.mustChangePassword) return <Navigate to={paths.firstSignIn} replace />;
  if (allow.includes(user.role)) return <Outlet />;

  // DECISION: an expert or admin who opens the site root (`/`) is sent to their own home instead of seeing GE-2 —
  // chose a redirect over the 403 block because the root is the address everybody types; KAPSAM silent
  if (user.role !== 'user' && location.pathname === paths.today) return <Navigate to={homeFor(user)} replace />;

  const forbidden = <NoPermissionPage shell={user.role === 'user' ? 'user' : 'panel'} />;
  if (nested) return forbidden;
  return user.role === 'user' ? (
    <UserShell signedIn>{forbidden}</UserShell>
  ) : (
    <PanelShell>{forbidden}</PanelShell>
  );
}

// Sign-in and sign-up pages: a signed-in user is sent to the remembered page or their home (ekranlar.md § 3.1)
export function GuestOnly() {
  const session = useSession();
  const location = useLocation();

  if (session.isPending) {
    return <PageSkeleton />;
  }
  if (session.isError) {
    return <ErrorState error={session.error} onRetry={() => void session.refetch()} />;
  }
  if (session.data.user) {
    return <Navigate to={destinationAfterSignIn(session.data.user, location.state)} replace />;
  }
  return <Outlet />;
}

// "/panel" opens the first page of the signed-in role (ekranlar.md § 13); the guard above has checked the role
export function PanelHomeRedirect() {
  const user = useSession().data?.user;
  return <Navigate to={user ? homeFor(user) : paths.signIn} replace />;
}

// Pages every visitor may open but whose shell depends on who looks at them: GE-2 "Bulunamadı" (ekranlar.md § 1.2)
export function SessionShell() {
  const session = useSession();
  const { pathname } = useLocation();
  // AU-5 draws its own bar (logo and "Çıkış yap" only) and handles every session state itself (ekranlar.md § 27.1)
  if (matchPath(paths.firstSignIn, pathname)) return <Outlet />;
  if (session.isPending) {
    return (
      <Bare>
        <PageSkeleton />
      </Bare>
    );
  }
  if (session.isError) {
    return (
      <Bare>
        <ErrorState error={session.error} onRetry={() => void session.refetch()} />
      </Bare>
    );
  }
  const user = session.data.user;
  // AU-6 for an expert or admin: the signed-out bar with "Panele dön", no K-28 strip (tasarim-dili.md § 7.37)
  if (user && user.role !== 'user' && matchPath(paths.legal, pathname)) return <UserShell signedIn={false} panelHome={homeFor(user)} />;
  if (user && user.role !== 'user') return <PanelShell />;
  return <UserShell signedIn={Boolean(user)} />;
}

