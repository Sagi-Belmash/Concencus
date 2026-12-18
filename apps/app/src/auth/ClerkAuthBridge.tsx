import { useAuth } from '@clerk/expo';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { queryClient } from '../api/queryClient';
import { AuthContext, type AuthState } from './AuthContext';
import { setTokenSource } from './token';

/** Lives inside ClerkProvider: feeds AuthContext and the module-level getToken(). */
export function ClerkAuthBridge({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken, signOut } = useAuth();

  // Set during render (not in an effect) so children's first queries already carry the token.
  setTokenSource(async () => (await getToken()) ?? null);

  // Refetch everything once the session is known and whenever the user changes,
  // so viewer-specific fields (myStance, markedHelpful, /me) are never stale.
  const lastUser = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!isLoaded) return;
    const current = userId ?? null;
    const prev = lastUser.current;
    lastUser.current = current;
    if (prev === current) return;
    if (current !== null) void queryClient.invalidateQueries();
    else if (prev) queryClient.clear();
  }, [isLoaded, userId]);

  const value = useMemo<AuthState>(
    () => ({
      isLoaded,
      signedIn: isLoaded && isSignedIn === true,
      userId: userId ?? null,
      isMock: false,
      signOut: async () => {
        await signOut();
        queryClient.clear();
      },
      signInDemo: null,
    }),
    [isLoaded, isSignedIn, userId, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
