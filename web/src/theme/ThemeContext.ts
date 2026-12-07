import { createContext, useContext } from 'react';
import type { ResolvedTheme, TextSize, ThemePreference } from '../lib/theme.ts';

export interface ThemeContextValue {
  themePreference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  textSize: TextSize;
  setThemePreference: (preference: ThemePreference) => void;
  setTextSize: (size: TextSize) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

// The settings page (ST-2, İP-31) uses this hook.
export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
  return value;
}
