import { useClerk } from '@clerk/expo';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

/** Web: completes a Google redirect (incl. first-time sign-up transfer) on /sign-in?sso=callback. */
export function useSsoCallback(active: boolean, returnTo: string): { error: unknown } {
  const clerk = useClerk();
  const started = useRef(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!active || started.current || !clerk.loaded) return;
    started.current = true;
    clerk
      .handleRedirectCallback(
        {
          signInForceRedirectUrl: returnTo,
          signUpForceRedirectUrl: returnTo,
          signInUrl: '/sign-in',
          signUpUrl: '/sign-in',
        },
        async (to) => {
          const origin = window.location.origin;
          const path = to.startsWith(origin) ? to.slice(origin.length) : to;
          router.replace(path.startsWith('/') && !path.startsWith('//') ? path : returnTo);
        },
      )
      .catch(setError);
  }, [active, clerk, clerk.loaded, returnTo]);

  return { error };
}
