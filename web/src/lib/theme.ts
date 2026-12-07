// Theme and font-size logic (tasarim-dili.md § 8.2). No React here: the provider and the pre-paint script
// (web/public/theme-init.js, which repeats the read part in plain JavaScript) use these rules.

export type ThemePreference = 'system' | 'light' | 'dark' | 'hc';
export type ResolvedTheme = 'light' | 'dark' | 'hc';
export type TextSize = 100 | 115 | 130;

export const THEME_STORAGE_KEY = 'fizyoplan.theme';
export const TEXT_STORAGE_KEY = 'fizyoplan.text';

export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark', 'hc'];
export const TEXT_SIZES: readonly TextSize[] = [100, 115, 130];

export const DEFAULT_THEME: ThemePreference = 'system';
export const DEFAULT_TEXT_SIZE: TextSize = 100;

export function isThemePreference(value: unknown): value is ThemePreference {
  return THEME_PREFERENCES.some((theme) => theme === value);
}

export function parseTextSize(value: unknown): TextSize | null {
  const size = typeof value === 'string' ? Number(value) : value;
  return TEXT_SIZES.find((candidate) => candidate === size) ?? null;
}

// "System" follows the browser's light / dark setting (KAPSAM § 2 themes).
export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light';
  return preference;
}

// localStorage can throw (private window, blocked site data): every access is wrapped, the app still works.
export function readStoredTheme(): ThemePreference {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(value) ? value : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function readStoredTextSize(): TextSize {
  try {
    return parseTextSize(window.localStorage.getItem(TEXT_STORAGE_KEY)) ?? DEFAULT_TEXT_SIZE;
  } catch {
    return DEFAULT_TEXT_SIZE;
  }
}

export function storeTheme(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // The choice only lasts until the page is closed
  }
}

export function storeTextSize(size: TextSize): void {
  try {
    window.localStorage.setItem(TEXT_STORAGE_KEY, String(size));
  } catch {
    // The choice only lasts until the page is closed
  }
}

export function applyToDocument(theme: ResolvedTheme, size: TextSize): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.text = String(size);
}
