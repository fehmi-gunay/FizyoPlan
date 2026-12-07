import { useId, useRef } from 'react';
import { Link } from 'react-aria-components';
import { Outlet } from 'react-router';
import { ButtonLink } from '../components/Button.tsx';
import { initialsOf } from '../lib/initials.ts';
import { paths } from '../routes.ts';
import { placeholderSession } from '../session/placeholderSession.ts';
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
}

const items: readonly MenuItem[] = [
  { to: paths.today, icon: 'today', label: tr.userShell.items.today, end: true },
  { to: paths.plan, icon: 'calendar_month', label: tr.userShell.items.plan },
  { to: paths.progress, icon: 'show_chart', label: tr.userShell.items.progress },
  { to: paths.profile, icon: 'person', label: tr.userShell.items.profile },
];

// Shell of every user page: top bar, phone menu panel, K-28 strip, then the page (tasarim-dili.md § 7.1, § 7.2).
// Signed-out visitors get the short bar (logo and one link) instead of the menu; the strip stays on both.
export function UserShell() {
  const { signedIn, userName } = placeholderSession;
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
          <Link href={paths.today} className={styles.logo}>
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
              <ButtonLink variant="outline" href={paths.signIn}>
                {tr.userShell.signIn}
              </ButtonLink>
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
      <DiagnosisNotice />
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
