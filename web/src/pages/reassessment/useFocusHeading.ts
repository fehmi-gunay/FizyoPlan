import { useEffect } from 'react';

// A page opens with focus on its h1 (ekranlar.md § 1.4). The shell does it when the address changes; a page whose h1
// only appears after its data has loaded (the loading state has no title) calls this with `ready` so the focus moves
// once the title exists. `key` moves it again when the page shows another view under the same address.
export function useFocusHeading(ready: boolean, key?: string): void {
  useEffect(() => {
    if (!ready) return;
    const heading = document.querySelector<HTMLElement>('main h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [ready, key]);
}
