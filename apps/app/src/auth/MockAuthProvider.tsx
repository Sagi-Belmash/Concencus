import { mockMe } from '@consensus/shared/mocks';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { queryClient } from '../api/queryClient';
import { AuthContext, type AuthState } from './AuthContext';
import { AUTH_MISCONFIGURED } from './config';
import { setTokenSource } from './token';

/**
 * No Clerk key: signed in as the mock fixture user; getToken() is always null.
 * Against the real API (misconfigured build) start signed out, so guards send people to
 * the sign-in screen, which shows what is wrong instead of failing every write with 401.
 */
export function MockAuthProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(!AUTH_MISCONFIGURED);

  useEffect(() => setTokenSource(null), []);

  const value = useMemo<AuthState>(
    () => ({
      isLoaded: true,
      signedIn,
      userId: signedIn ? mockMe().id : null,
      isMock: true,
      signOut: async () => {
        setSignedIn(false);
        queryClient.clear();
      },
      signInDemo: () => setSignedIn(true),
    }),
    [signedIn],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
