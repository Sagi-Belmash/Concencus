import { useSignIn } from '@clerk/expo';
import { useCallback } from 'react';
import type { GoogleOutcome } from './useGoogleSignIn';

/**
 * Web: full-page redirect through Google and Clerk.
 * New accounts come back to /sign-in?sso=callback (see useSsoCallback.web) to finish sign-up.
 */
export function useGoogleSignIn(): (returnTo: string) => Promise<GoogleOutcome> {
  const { signIn } = useSignIn();

  return useCallback(
    async (returnTo: string) => {
      const origin = window.location.origin;
      const { error } = await signIn.sso({
        strategy: 'oauth_google',
        redirectUrl: `${origin}${returnTo}`,
        redirectCallbackUrl: `${origin}/sign-in?sso=callback&returnTo=${encodeURIComponent(returnTo)}`,
      });
      if (error) throw error;
      return 'redirecting';
    },
    [signIn],
  );
}
