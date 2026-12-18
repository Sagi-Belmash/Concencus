import { USE_MOCKS } from '../api/config';

// Literal dotted access so Expo inlines it at build time.
export const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

/** Real Clerk when a key is set; otherwise the mock "demo user" provider. */
export const CLERK_ENABLED = CLERK_PUBLISHABLE_KEY.trim().length > 0;

/**
 * Real API but no Clerk key: the demo provider can't produce a token, so every write
 * would 401. Pure so it can be tested.
 */
export function isAuthMisconfigured(useMocks: boolean, clerkKey: string): boolean {
  return !useMocks && clerkKey.trim().length === 0;
}

export const AUTH_MISCONFIGURED = isAuthMisconfigured(USE_MOCKS, CLERK_PUBLISHABLE_KEY);

export const AUTH_MISCONFIGURED_MESSAGE =
  'Sign-in is not configured: EXPO_PUBLIC_USE_MOCKS=false but EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is empty. ' +
  'The app talks to the real API without a token, so every vote, post and settings change will fail (401). ' +
  'Set the Clerk publishable key, or set EXPO_PUBLIC_USE_MOCKS=true.';
