import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useSession } from '../session/useSession.ts';

// A page opens with focus on its h1 (ekranlar.md § 1.4), so a keyboard or screen-reader user starts at the title
// and not at the top bar. Runs on every address change and once more when the session becomes known: on first load
// the page (and its h1) only exists after that. A page's own focus effect (AU-2d: password) runs after this one
// and wins.
export function RouteFocus() {
  const { pathname } = useLocation();
  const sessionPending = useSession().isPending;
  useEffect(() => {
    const heading = document.querySelector<HTMLElement>('main h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [pathname, sessionPending]);
  return null;
}
