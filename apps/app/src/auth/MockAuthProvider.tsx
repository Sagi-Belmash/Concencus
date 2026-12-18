import { mockMe } from '@consensus/shared/mocks';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { queryClient } from '../api/queryClient';
import { AuthContext, type AuthState } from './AuthContext';
import { setTokenSource } from './token';

/** No Clerk key: signed in as the mock fixture user; getToken() is always null. */
export function MockAuthProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(true);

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
