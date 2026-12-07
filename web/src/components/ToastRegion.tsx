import {
  Button,
  Text,
  UNSTABLE_Toast as Toast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastRegion as ToastRegion,
} from 'react-aria-components';
import { tr } from '../strings/tr.ts';
import { toastQueue, type ToastContent as ToastData } from './toastQueue.ts';
import styles from './ToastRegion.module.css';

// Put once in the app root. Pauses on hover and focus (react-aria), the roles (alert / alertdialog) come from react-aria and are kept.
export function AppToastRegion() {
  return (
    <ToastRegion<ToastData> queue={toastQueue} className={styles.region} aria-label={tr.notifications}>
      {({ toast }) => (
        <Toast toast={toast} className={styles.toast}>
          <ToastContent className={styles.content}>
            <Text slot="title">{toast.content.message}</Text>
          </ToastContent>
          {toast.content.action ? (
            <Button
              className={styles.action}
              onPress={() => {
                toast.content.action?.onPress();
                toastQueue.close(toast.key);
              }}
            >
              {toast.content.action.label}
            </Button>
          ) : null}
        </Toast>
      )}
    </ToastRegion>
  );
}
