import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  applyToDocument,
  readStoredTextSize,
  readStoredTheme,
  resolveTheme,
  storeTextSize,
  storeTheme,
  type TextSize,
  type ThemePreference,
} from '../lib/theme.ts';
import { ThemeContext } from './ThemeContext.ts';

const DARK_QUERY = '(prefers-color-scheme: dark)';

// Sets data-theme and data-text on <html> and remembers the choice (tasarim-dili.md § 8.2).
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(readStoredTheme);
  const [textSize, setTextSizeState] = useState<TextSize>(readStoredTextSize);
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => window.matchMedia(DARK_QUERY).matches);

  // "System" follows the browser and listens for changes
  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme = resolveTheme(themePreference, systemPrefersDark);

  useEffect(() => {
    applyToDocument(resolvedTheme, textSize);
  }, [resolvedTheme, textSize]);

  const value = useMemo(
    () => ({
      themePreference,
      resolvedTheme,
      textSize,
      setThemePreference: (preference: ThemePreference) => {
        storeTheme(preference);
        setThemePreferenceState(preference);
      },
      setTextSize: (size: TextSize) => {
        storeTextSize(size);
        setTextSizeState(size);
      },
    }),
    [themePreference, resolvedTheme, textSize],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
