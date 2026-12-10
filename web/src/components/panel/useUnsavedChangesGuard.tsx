import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { useBlocker } from 'react-router';
import { tr } from '../../strings/tr.ts';
import { Button } from '../Button.tsx';
import { Dialog } from '../Dialog.tsx';
import { shouldBlock, type GuardState } from './unsavedBlock.ts';

interface UnsavedChangesGuard {
  // Render this once in the page (it is the "Değişiklikler kaydedilmedi" window; nothing while it is closed)
  dialog: ReactNode;
  // Call it after a successful save, BEFORE navigating to the detail page. It lets the next navigation through
  // without the window (a state change would only apply after the next render, too late for `navigate()`).
  markSaved: () => void;
}

// "Değişiklikler kaydedilmedi" window (tasarim-dili.md § 7.28, XP-4d): every way out of the page (back link, menu,
// the browser's back button) asks first; closing the tab shows the browser's own warning. Needs the data router
// (`createBrowserRouter`), which the app uses.
//
// Usage:
//   const { dialog, markSaved } = useUnsavedChangesGuard(form.formState.isDirty);
//   ... on save success:  markSaved(); navigate(detailPath);
//   ... in the JSX:       {dialog}
export function useUnsavedChangesGuard(dirty: boolean): UnsavedChangesGuard {
  // The blocker function reads this ref at the moment of navigation, never a stale render value
  const state = useRef<GuardState>({ dirty, saved: false });
  useEffect(() => {
    state.current.dirty = dirty;
    // New changes after a "saved" mean the person keeps editing: guard again
    if (dirty) state.current.saved = false;
  }, [dirty]);

  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    shouldBlock(state.current, currentLocation, nextLocation),
  );

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (!state.current.saved) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const markSaved = useCallback(() => {
    state.current.saved = true;
  }, []);

  const t = tr.panelCommon.unsaved;
  const dialog = (
    <Dialog
      isOpen={blocker.state === 'blocked'}
      onOpenChange={(open) => {
        if (!open && blocker.state === 'blocked') blocker.reset();
      }}
      title={t.title}
      actions={
        <>
          {/* The safe choice comes first and takes the focus */}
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
  return { dialog, markSaved };
}
