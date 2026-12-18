export const SIGN_IN_PATH = '/sign-in';

/**
 * Only same-app absolute paths are allowed as a return target ("/d/42"),
 * never "//evil.com", full URLs, or the sign-in screen itself.
 */
export function safeReturnTo(raw: string | string[] | null | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  if (value === SIGN_IN_PATH || value.startsWith(`${SIGN_IN_PATH}?`) || value.startsWith(`${SIGN_IN_PATH}/`)) return null;
  return value;
}

/** Link to the sign-in screen that comes back to `returnTo` afterwards. */
export function signInHref(returnTo?: string | null): string {
  const target = safeReturnTo(returnTo);
  return target ? `${SIGN_IN_PATH}?returnTo=${encodeURIComponent(target)}` : SIGN_IN_PATH;
}

/** Where to go after a successful sign-in. */
export function afterSignInPath(raw: string | string[] | null | undefined): string {
  return safeReturnTo(raw) ?? '/';
}
