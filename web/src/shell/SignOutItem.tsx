import { Button } from 'react-aria-components';
import { Icon } from '../components/Icon.tsx';
import styles from './NavItem.module.css';

// "Çıkış yap" at the bottom of the panel menu: looks like a menu item, but it does something (a button)
export function SignOutItem({ label, onPress, isDisabled }: { label: string; onPress: () => void; isDisabled?: boolean }) {
  return (
    <Button className={`${styles.item} ${styles.button}`} onPress={onPress} isDisabled={isDisabled}>
      <Icon name="logout" />
      {label}
    </Button>
  );
}
