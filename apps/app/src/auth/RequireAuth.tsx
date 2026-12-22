import { Redirect, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { useAuthState } from './AuthContext';
import { signInHref } from './returnTo';
import { Loading } from '../ui/Feedback';

/**
 * Screen guard: wrap a whole screen that needs a user (settings, create debate, profile edit).
 * Waits for the session to restore, then redirects to /sign-in?returnTo=<this screen>.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isLoaded, signedIn } = useAuthState();
  const pathname = usePathname();

  if (!isLoaded) return <Loading />;
  if (!signedIn) return <Redirect href={signInHref(pathname)} />;
  return <>{children}</>;
}
