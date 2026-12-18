/**
 * Native: nothing to do. The in-app browser hands the result straight back to useGoogleSignIn.
 * The web version (useSsoCallback.web.ts) finishes Google redirects that land on /sign-in?sso=callback.
 */
export function useSsoCallback(_active: boolean, _returnTo: string): { error: unknown } {
  return { error: null };
}
