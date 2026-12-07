import { useEffect } from 'react';
import { useLocation } from 'react-router';

// A page opens with focus on its h1 (ekranlar.md § 1.4), so a keyboard or screen-reader user starts at the title
// and not at the top bar. Runs on every address change and once on load.
export function RouteFocus() {
  const { pathname } = useLocation();
  useEffect(() => {
    const heading = document.querySelector<HTMLElement>('main h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}
