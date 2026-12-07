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
  onClose: () => void;
  navLabel: string;
  children: ReactNode;
  className?: string;
}

// The panel drops down under the top bar. Behind it a scrim; a click on the scrim closes the panel (§ 7.1).
export function MenuPanel({ id, open, onClose, navLabel, children, className }: MenuPanelProps) {
  const wide = className ? ` ${className}` : '';
  return (
    <>
      {open ? <div className={`${styles.scrim}${wide}`} onClick={onClose} aria-hidden="true" /> : null}
      <nav id={id} aria-label={navLabel} hidden={!open} className={`${styles.panel}${wide}`}>
        {children}
      </nav>
    </>
  );
}
