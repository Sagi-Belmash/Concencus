// Literal dotted access so Expo inlines it at build time.
export const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

/** Real Clerk when a key is set; otherwise the mock "demo user" provider. */
export const CLERK_ENABLED = CLERK_PUBLISHABLE_KEY.trim().length > 0;
