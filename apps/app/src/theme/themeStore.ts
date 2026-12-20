import { Platform } from 'react-native';
import { create } from 'zustand';
import type { ThemePreference } from '@consensus/ui';

const STORAGE_KEY = 'consensus.theme';

const isPreference = (value: string | null): value is ThemePreference =>
  value === 'system' || value === 'light' || value === 'dark';

// The web remembers the pick in localStorage; native follows the system again on
// the next launch until a store is added for it.
const readPreference = (): ThemePreference => {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return 'system';
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isPreference(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
};

const writePreference = (preference: ThemePreference) => {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, preference);
  } catch {
    // Private mode or a full quota: the theme still applies for this session.
  }
};

interface ThemeState {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  preference: readPreference(),
  setPreference: (preference) => {
    writePreference(preference);
    set({ preference });
  },
}));
