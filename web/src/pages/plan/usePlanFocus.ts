import { useEffect, type RefObject } from 'react';

// When a block replaces the previous one on the same page (waiting → result), focus moves to the new `h1` so a
// screen-reader and keyboard user starts at the result. `active` is false on the first render: the shell already
// moves focus on a page change.
export function useFocusHeading(container: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const heading = container.current?.querySelector('h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: false });
  }, [container, active]);
}
