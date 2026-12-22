import { useColorScheme } from 'nativewind';
import { ThemeProvider } from './ThemeProvider';
import { useThemeStore } from './themeStore';
import type { ThemePreference } from '@consensus/ui';

export type { ThemePreference };
export { ThemeProvider, useThemeStore };

/** The theme as it is showing right now, whichever way it was chosen. */
export function useScheme(): 'light' | 'dark' {
  const { colorScheme } = useColorScheme();
  return colorScheme === 'dark' ? 'dark' : 'light';
}

export function useTheme() {
  const preference = useThemeStore((state) => state.preference);
  const setPreference = useThemeStore((state) => state.setPreference);
  return { preference, setPreference, scheme: useScheme() };
}
