import type { ReactNode, Ref } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Icon } from '../components/Icon.tsx';
import styles from './MenuControls.module.css';

interface MenuButtonProps {
  open: boolean;
  onPress: () => void;
  openText: string;
  closeText: string;
  buttonRef: Ref<HTMLButtonElement>;
  panelId: string;
  // The shell hides the button at the width where the menu items are visible (container query)
  className?: string;
}

// "Menü" / "Kapat" button of the phone menu (tasarim-dili.md § 7.1)
export function MenuButton({ open, onPress, openText, closeText, buttonRef, panelId, className }: MenuButtonProps) {
  return (
    <AriaButton
      ref={buttonRef}
      onPress={onPress}
      aria-expanded={open}
      aria-controls={panelId}
      className={className ? `${styles.button} ${className}` : styles.button}
    >
      <Icon name={open ? 'close' : 'menu'} size={1.25} />
      {open ? closeText : openText}
    </AriaButton>
  );
}

interface MenuPanelProps {
  id: string;
  open: boolean;
  navLabel: string;
  children: ReactNode;
  className?: string;
}

// The panel drops down under the top bar and pushes the page down; there is no scrim (§ 7.1).
export function MenuPanel({ id, open, navLabel, children, className }: MenuPanelProps) {
  return (
    <nav
      id={id}
      aria-label={navLabel}
      hidden={!open}
      className={className ? `${styles.panel} ${className}` : styles.panel}
    >
      {children}
    </nav>
  );
}
