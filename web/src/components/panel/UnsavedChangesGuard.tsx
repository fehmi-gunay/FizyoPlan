import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import { tr } from '../../strings/tr.ts';
import { Button } from '../Button.tsx';
import { Dialog } from '../Dialog.tsx';

interface UnsavedChangesGuardProps {
  // True while the form has changes that are not saved. After a successful save the page sets it to false BEFORE it
  // navigates, so the window does not appear.
  dirty: boolean;
}

// "Değişiklikler kaydedilmedi" window (tasarim-dili.md § 7.28, XP-4d): every way out of the page (back link, menu,
// the browser's back button) asks first; closing the tab shows the browser's own warning. Renders nothing while the
// form is unchanged. Needs the data router (`createBrowserRouter`), which the app uses.
export function UnsavedChangesGuard({ dirty }: UnsavedChangesGuardProps) {
  const blocker = useBlocker(dirty);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const t = tr.panelCommon.unsaved;
  return (
    <Dialog
      isOpen={blocker.state === 'blocked'}
      onOpenChange={(open) => {
        if (!open && blocker.state === 'blocked') blocker.reset();
      }}
      title={t.title}
      actions={
        <>
          {/* The safe choice takes the focus first (Dialog focuses the first button) */}
          <Button variant="outline" onPress={() => blocker.state === 'blocked' && blocker.reset()}>
            {t.stay}
          </Button>
          <Button variant="danger" onPress={() => blocker.state === 'blocked' && blocker.proceed()}>
            {t.leave}
          </Button>
        </>
      }
    >
      <p>{t.text}</p>
    </Dialog>
  );
}
