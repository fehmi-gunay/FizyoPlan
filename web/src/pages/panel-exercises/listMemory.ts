import { paths } from '../../routes.ts';

// The list's filters live in its address (ekranlar.md § 14.1). Detail and form pages link back with the last one, so
// "Egzersizler" returns to the same filters (ekranlar.md § 15.1). Kept for the tab only.
const KEY = 'fizyoplan.panelExercises.listSearch';

export function rememberListSearch(search: string): void {
  try {
    window.sessionStorage.setItem(KEY, search);
  } catch {
    // Storage may be blocked: the back link then opens the plain list
  }
}

export function listHref(): string {
  try {
    return `${paths.panel.exercises}${window.sessionStorage.getItem(KEY) ?? ''}`;
  } catch {
    return paths.panel.exercises;
  }
}
