import { UNSTABLE_ToastQueue as ToastQueue } from 'react-aria-components';

export interface ToastContent {
  message: string;
  // An action such as "Geri al" (tasarim-dili.md § 7.16)
  action?: { label: string; onPress: () => void };
}

const TOAST_MS = 5000;
const TOAST_WITH_ACTION_MS = 10000;

// The queue lives outside React so any code can show a toast: toast('Kaydedildi.')
export const toastQueue = new ToastQueue<ToastContent>({ maxVisibleToasts: 3 });

// Short result messages only; an error or a risk is never a toast, it is an Alert box (§ 7.16).
export function toast(message: string, action?: ToastContent['action']): string {
  return toastQueue.add({ message, action }, { timeout: action ? TOAST_WITH_ACTION_MS : TOAST_MS });
}
