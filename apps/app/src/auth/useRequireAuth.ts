import { router, usePathname } from 'expo-router';
import { useCallback } from 'react';
import { useAuthState } from './AuthContext';
import { signInHref } from './returnTo';

/**
 * Action guard for buttons on public screens (vote, post, reply, "This changed my mind", helpful).
 *   const requireAuth = useRequireAuth();
 *   onPress={() => requireAuth(() => setConfirmOpen(true))}
 * Signed in: runs the action and returns true. Signed out: opens sign-in (coming back here) and returns false.
 */
export function useRequireAuth(): (action?: () => void) => boolean {
  const { isLoaded, signedIn } = useAuthState();
  const pathname = usePathname();

  return useCallback(
    (action?: () => void) => {
      if (isLoaded && signedIn) {
        action?.();
        return true;
      }
      router.push(signInHref(pathname));
      return false;
    },
    [isLoaded, signedIn, pathname],
  );
}
