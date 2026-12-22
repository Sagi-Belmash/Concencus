import { useEffect, useRef, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';
import { useColorScheme } from 'nativewind';
import { useThemeStore } from './themeStore';

/** Phone browsers tint their chrome from this tag, so it follows the page's own ground colour. */
function syncBrowserChrome() {
  if (Platform.OS !== 'web') return;
  requestAnimationFrame(() => {
    const ground = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ground);
  });
}

/**
 * Applies the theme preference to the root: a `dark` class on the web document,
 * the colour-scheme setting on native. Every colour token is a CSS variable with
 * a light and a dark value, so this is the only place that switches them.
 */
export function ThemeProvider({ children }: PropsWithChildren) {
  const { setColorScheme } = useColorScheme();
  const preference = useThemeStore((state) => state.preference);

  // The setter is a fresh function every render; keep it in a ref so the effect
  // only runs when the preference really changes.
  const applyRef = useRef(setColorScheme);
  applyRef.current = setColorScheme;

  useEffect(() => {
    const apply = applyRef.current;
    if (Platform.OS === 'web' && preference === 'system') {
      // The web document only follows the system while nothing was picked by hand.
      const query = window.matchMedia('(prefers-color-scheme: dark)');
      const follow = () => {
        apply(query.matches ? 'dark' : 'light');
        syncBrowserChrome();
      };
      follow();
      query.addEventListener('change', follow);
      return () => query.removeEventListener('change', follow);
    }
    apply(preference);
    syncBrowserChrome();
  }, [preference]);

  return <>{children}</>;
}
