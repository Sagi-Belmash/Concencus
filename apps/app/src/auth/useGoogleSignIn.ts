import { useSSO } from '@clerk/expo/experimental';
import * as AuthSession from 'expo-auth-session';
import { useCallback } from 'react';

/** 'done' = session active; 'cancelled' = user closed the browser; 'redirecting' = web full-page redirect. */
export type GoogleOutcome = 'done' | 'cancelled' | 'redirecting';

/**
 * Native (iOS/Android, incl. Expo Go): in-app browser via expo-web-browser.
 * Redirects back to the sign-in route so no extra callback screen is needed.
 * Allowlist the logged URL in Clerk → Native applications → Redirect URLs.
 */
export function useGoogleSignIn(): (returnTo: string) => Promise<GoogleOutcome> {
  const { startSSOFlow } = useSSO();

  return useCallback(
    async (_returnTo: string) => {
      const redirectUrl = AuthSession.makeRedirectUri({ path: 'sign-in' });
      if (__DEV__) console.log(`[auth] Google redirect URL (allowlist in Clerk): ${redirectUrl}`);
      const { createdSessionId, authSessionResult } = await startSSOFlow({ strategy: 'oauth_google', redirectUrl });
      if (createdSessionId || authSessionResult?.type === 'success') return 'done';
      return 'cancelled';
    },
    [startSSOFlow],
  );
}
