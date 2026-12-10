import { useId, useRef, type ReactNode } from 'react';
import { Link } from 'react-aria-components';
import { Outlet } from 'react-router';
import { useSession } from '../session/useSession.ts';
import { useSignOut } from '../session/useSignOut.ts';
import { panelHome, paths, type PanelRole } from '../routes.ts';
import { tr } from '../strings/tr.ts';
import { MenuButton, MenuPanel } from './MenuControls.tsx';
import { NavItem } from './NavItem.tsx';
import { SignOutItem } from './SignOutItem.tsx';
import { useMenuState } from './useMenuState.ts';
import styles from './PanelShell.module.css';

const t = tr.panelShell;

interface PanelItem {
  to: string;
  icon: 'assignment' | 'directions_run' | 'rule' | 'dashboard' | 'group' | 'history' | 'monitoring' | 'settings';
  label: string;
}

const contentItems: readonly PanelItem[] = [
  { to: paths.panel.plans, icon: 'assignment', label: t.items.plans },
  { to: paths.panel.exercises, icon: 'directions_run', label: t.items.exercises },
  { to: paths.panel.clinicalRules, icon: 'rule', label: t.items.clinicalRules },
];

// ST-2b "Ayarlar" (theme and font size): the last item of the expert and the admin menu
const settingsItem: PanelItem = { to: paths.panel.settings, icon: 'settings', label: tr.profile.panelMenuSettings };

const managementItems: readonly PanelItem[] = [
  { to: paths.panel.overview, icon: 'dashboard', label: t.items.overview },
  { to: paths.panel.users, icon: 'group', label: t.items.users },
  { to: paths.panel.loginLogs, icon: 'history', label: t.items.loginLogs },
  { to: paths.panel.statistics, icon: 'monitoring', label: t.items.statistics },
];

interface MenuItemsProps {
  role: PanelRole;
  large?: boolean;
  onNavigate?: () => void;
}

// Expert menu: no heading. Admin menu: "Yönetim" group, then "İçerik" (tasarim-dili.md § 7.17).
function MenuItems({ role, large, onNavigate }: MenuItemsProps) {
  const groupHeadingId = useId();
  const contentHeadingId = useId();
  const renderItems = (list: readonly PanelItem[]): ReactNode =>
    list.map((item) => <NavItem key={item.to} {...item} large={large} onNavigate={onNavigate} />);

  if (role === 'expert') return <>{renderItems([...contentItems, settingsItem])}</>;
  return (
    <>
      <div role="group" aria-labelledby={groupHeadingId} className={styles.group}>
        <p id={groupHeadingId} className={styles.groupTitle}>
          {t.groupManagement}
        </p>
        {renderItems(managementItems)}
      </div>
      <div role="group" aria-labelledby={contentHeadingId} className={styles.group}>
        <p id={contentHeadingId} className={styles.groupTitle}>
          {t.groupContent}
        </p>
        {renderItems(contentItems)}
      </div>
      {renderItems([settingsItem])}
    </>
  );
}

function SignOut({ role, name }: { role: PanelRole; name: string }) {
  const { signOut, isPending } = useSignOut();
  return (
    <div className={styles.who}>
      <p className={styles.whoName}>
        {t.roles[role]} · {name}
      </p>
      <SignOutItem label={t.signOut} onPress={signOut} isDisabled={isPending} />
    </div>
  );
}

// Shell of the expert and admin panel: side menu from 56 em, below that a bar with the phone menu panel.
// No K-28 strip here (tasarim-dili.md § 7.17).
// `children` replaces the routed page, e.g. for the GE-2 block a guard draws. Only rendered for expert and admin.
export function PanelShell({ children }: { children?: ReactNode }) {
  const user = useSession().data?.user;
  const role: PanelRole = user?.role === 'admin' ? 'admin' : 'expert';
  const name = user ? `${user.firstName} ${user.lastName}` : '';
  const buttonRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const menu = useMenuState({ buttonRef, areaRef });
  const panelId = useId();

  return (
    <div className={styles.shell}>
      <a href="#main-content" className={styles.skip}>
        {tr.userShell.skipToContent}
      </a>
      <div className={styles.layout}>
        <aside className={styles.side}>
          <Link href={panelHome(role)} className={styles.logo}>
            {tr.appName}
          </Link>
          <nav aria-label={t.navLabel} className={styles.sideNav}>
            <MenuItems role={role} />
          </nav>
          <SignOut role={role} name={name} />
        </aside>
        <div className={styles.column}>
          <div ref={areaRef} className={`${styles.narrowOnly}`}>
            <header className={styles.bar}>
              <Link href={panelHome(role)} className={styles.logo}>
                {tr.appName}
              </Link>
              <MenuButton
                open={menu.open}
                onPress={menu.toggle}
                openText={t.menuOpen}
                closeText={t.menuClose}
                buttonRef={buttonRef}
                panelId={panelId}
              />
            </header>
            <MenuPanel id={panelId} open={menu.open} navLabel={t.navLabel}>
              <MenuItems role={role} large onNavigate={menu.close} />
              <SignOut role={role} name={name} />
            </MenuPanel>
          </div>
          <main id="main-content" tabIndex={-1} className={styles.main}>
            {children ?? <Outlet />}
          </main>
        </div>
      </div>
    </div>
  );
}
