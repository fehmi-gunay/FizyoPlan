import styles from './LandingPage.module.css';

// The four safety icons of LA-1 (Material Symbols Outlined, Apache-2.0, same source as src/assets/icons). They live
// in this folder so the shared Icon component and its name list stay untouched.
const files = import.meta.glob('./icons/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export type LandingIconName = 'verified' | 'health_and_safety' | 'pause_circle' | 'lock';

function pathOf(name: LandingIconName): string {
  const svg = files[`./icons/${name}.svg`] ?? '';
  return /<path[^>]* d="([^"]+)"/.exec(svg)?.[1] ?? '';
}

// Decoration only: the title next to it carries the meaning
export function LandingIcon({ name }: { name: LandingIconName }) {
  return (
    <svg
      className={styles.itemIconSvg}
      viewBox="0 -960 960 960"
      width="1.5rem"
      height="1.5rem"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={pathOf(name)} />
    </svg>
  );
}
