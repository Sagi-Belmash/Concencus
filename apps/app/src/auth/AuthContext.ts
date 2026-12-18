import { createContext, useContext } from 'react';

export interface AuthState {
  /** False until the session is restored (secure store / cookies). Don't redirect before this. */
  isLoaded: boolean;
  signedIn: boolean;
  userId: string | null;
  /** True when running without Clerk keys (demo user). */
  isMock: boolean;
  signOut: () => Promise<void>;
  /** Mock mode only: "Continue as demo user". Null with real Clerk. */
  signInDemo: (() => void) | null;
}

const signedOut: AuthState = {
  isLoaded: false,
  signedIn: false,
  userId: null,
  isMock: true,
  signOut: async () => undefined,
  signInDemo: null,
};

export const AuthContext = createContext<AuthState>(signedOut);

/** Auth status for any screen. Safe in both Clerk and mock mode. */
export function useAuthState(): AuthState {
  return useContext(AuthContext);
}
