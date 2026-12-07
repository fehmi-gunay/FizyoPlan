import type { ReactNode } from 'react';
import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import styles from './Dialog.module.css';

interface DialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  children: ReactNode;
  // Buttons at the bottom right (on a phone full width, main action last). Focus returns to the opener on close.
  actions: ReactNode;
  // Long text (e.g. the KVKK disclosure): title and actions stay, the text scrolls and can be focused for the keyboard
  scrollable?: boolean;
  // Wider variant for the "Nasıldı?" dialog (tasarim-dili.md § 7.23)
  wide?: boolean;
}

// Dialog on react-aria Modal: focus stays inside, Esc and a click outside close it (tasarim-dili.md § 7.15).
export function Dialog({ isOpen, onOpenChange, title, children, actions, scrollable, wide }: DialogProps) {
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={onOpenChange} isDismissable className={styles.overlay}>
      <Modal className={wide ? `${styles.modal} ${styles.wide}` : styles.modal}>
        <AriaDialog className={styles.dialog}>
          <Heading slot="title" className={styles.title}>
            {title}
          </Heading>
          <div
            className={scrollable ? `${styles.content} ${styles.scrollable}` : styles.content}
            tabIndex={scrollable ? 0 : undefined}
          >
            {children}
          </div>
          <div className={styles.actions}>{actions}</div>
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
