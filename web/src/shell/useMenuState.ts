import { useCallback, useEffect, useState, type RefObject } from 'react';
import { useLocation } from 'react-router';

// State of the phone menu panel (tasarim-dili.md § 7.1). The panel closes on Esc, on a click outside, when an item
// is pressed and when the address changes (also the browser's back button). Focus returns to the "Menü" button on
// each of these, except after a page change: then the new page's h1 takes focus (RouteFocus).
interface MenuRefs {
  buttonRef: RefObject<HTMLButtonElement | null>;
  // The bar and its panel: a pointer press outside it closes the panel
  areaRef: RefObject<HTMLDivElement | null>;
}

export function useMenuState({ buttonRef, areaRef }: MenuRefs) {
  const { pathname } = useLocation();
  // The panel is open only for the address it was opened on: a new address closes it without an effect
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;

  const close = useCallback(() => {
    setOpenAt(null);
    buttonRef.current?.focus();
  }, [buttonRef]);
  const toggle = useCallback(() => setOpenAt((value) => (value === pathname ? null : pathname)), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (areaRef.current && event.target instanceof Node && !areaRef.current.contains(event.target)) close();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, close, areaRef]);

  return { open, close, toggle };
}
