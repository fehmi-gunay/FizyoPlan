import { useId, useRef, type ReactNode } from 'react';
import { Link } from 'react-aria-components';
import { Outlet, useLocation } from 'react-router';
import { ButtonLink } from '../components/Button.tsx';
import { initialsOf } from '../lib/initials.ts';
import { paths } from '../routes.ts';
import { useSession } from '../session/useSession.ts';
import { tr } from '../strings/tr.ts';
import { DiagnosisNotice } from './DiagnosisNotice.tsx';
import { MenuButton, MenuPanel } from './MenuControls.tsx';
import { NavItem } from './NavItem.tsx';
import { useMenuState } from './useMenuState.ts';
import styles from './UserShell.module.css';

interface MenuItem {
  to: string;
  icon: 'today' | 'calendar_month' | 'show_chart' | 'person';
  label: string;
  end?: boolean;
  // Pages opened from this item keep it selected (EX-1 opens from Bugün, or from Planım with `?kaynak=plan`; ekranlar.md § 1.2)
  alsoCurrentUnder?: readonly { base: string; fromPlan: boolean }[];
}

const items: readonly MenuItem[] = [
  { to: paths.today, icon: 'today', label: tr.userShell.items.today, end: true, alsoCurrentUnder: [{ base: paths.exercise, fromPlan: false }] },
  { to: paths.plan, icon: 'calendar_month', label: tr.userShell.items.plan,
    alsoCurrentUnder: [{ base: paths.exercise, fromPlan: true }],
  },
  { to: paths.progress, icon: 'show_chart', label: tr.userShell.items.progress },
  { to: paths.profile, icon: 'person', label: tr.userShell.items.profile },
];

// Shell of every user page: top bar, phone menu panel, K-28 strip, then the page (tasarim-dili.md § 7.1, § 7.2).
// Signed-out visitors get the short bar (logo and one link) instead of the menu; the strip stays on both.
// `signedIn` is decided by the route (sign-in and sign-up pages are always the signed-out bar); `children` replaces
// the routed page, e.g. for the GE-2 block a guard draws.
// `panelHome`: an expert or admin reading a public page (AU-6) gets the signed-out bar with "Panele dön" and no K-28
// strip (tasarim-dili.md § 7.37).
export function UserShell({
  signedIn,
  children,
  panelHome: panelHomePath,
}: {
  signedIn: boolean;
  children?: ReactNode;
  panelHome?: string;
}) {
  const session = useSession();
  const { pathname } = useLocation();
  const user = session.data?.user;
  const userName = user ? `${user.firstName} ${user.lastName}` : '';
  // The signed-out bar offers the other auth page (ekranlar.md § 2.1, § 3.1); elsewhere "Giriş yap"
  const onSignIn = pathname === paths.signIn;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const menu = useMenuState({ buttonRef, areaRef });
  const panelId = useId();

  return (
    <div className={styles.shell}>
      <a href="#main-content" className={styles.skip}>
        {tr.userShell.skipToContent}
      </a>
      <div ref={areaRef}>
        <header className={styles.bar}>
          <Link href={signedIn ? paths.today : paths.landing} className={styles.logo}>
            {tr.appName}
          </Link>
          {signedIn ? (
            <>
              <nav aria-label={tr.userShell.mainMenuLabel} className={styles.wideNav}>
                {items.map((item) => (
                  <NavItem key={item.to} {...item} />
                ))}
              </nav>
              <Link
                href={paths.profile}
                aria-label={tr.userShell.profileLinkLabel(userName)}
                className={styles.avatar}
              >
                {initialsOf(userName)}
              </Link>
              <MenuButton
                open={menu.open}
                onPress={menu.toggle}
                openText={tr.userShell.menuOpen}
                closeText={tr.userShell.menuClose}
                buttonRef={buttonRef}
                panelId={panelId}
                className={styles.narrowOnly}
              />
            </>
          ) : (
            <div className={styles.signedOutAction}>
              {panelHomePath ? (
                <ButtonLink variant="outline" href={panelHomePath}>
                  {tr.ge2.backToPanel}
                </ButtonLink>
              ) : (
                <ButtonLink variant="outline" href={onSignIn ? paths.signUp : paths.signIn}>
                  {onSignIn ? tr.userShell.signUp : tr.userShell.signIn}
                </ButtonLink>
              )}
            </div>
          )}
        </header>
        {signedIn ? (
          <MenuPanel
            id={panelId}
            open={menu.open}
            navLabel={tr.userShell.mainMenuLabel}
            className={styles.narrowOnly}
          >
            {items.map((item) => (
              <NavItem key={item.to} {...item} large onNavigate={menu.close} />
            ))}
          </MenuPanel>
        ) : null}
      </div>
      {panelHomePath ? null : <DiagnosisNotice />}
      <main id="main-content" tabIndex={-1} className={styles.main}>
        {children ?? <Outlet />}
      </main>
    </div>
  );
}
