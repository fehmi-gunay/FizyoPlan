import { Link } from 'react-aria-components';
import { useLocation } from 'react-router';
import { Icon, type IconName } from '../components/Icon.tsx';
import styles from './NavItem.module.css';

interface NavItemProps {
  to: string;
  icon: IconName;
  label: string;
  // true: only this exact address is "current" (Bugün at "/"); false: the address and everything under it
  end?: boolean;
  // Called after a press, e.g. to close the phone menu panel
  onNavigate?: () => void;
  large?: boolean;
}

// Menu item of both shells: icon + text, aria-current="page" and the "selected" look on the current page.
export function NavItem({ to, icon, label, end, onNavigate, large }: NavItemProps) {
  const { pathname } = useLocation();
  const current = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
  return (
    <Link
      href={to}
      aria-current={current ? 'page' : undefined}
      onPress={onNavigate}
      className={large ? `${styles.item} ${styles.large}` : styles.item}
    >
      <Icon name={icon} />
      {label}
    </Link>
  );
}
