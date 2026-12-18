import { ClerkProvider } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import type { ReactNode } from 'react';
import { setAuthTokenGetter } from '../api/client';
import { ClerkAuthBridge } from './ClerkAuthBridge';
import { AUTH_MISCONFIGURED, AUTH_MISCONFIGURED_MESSAGE, CLERK_ENABLED, CLERK_PUBLISHABLE_KEY } from './config';
import { MockAuthProvider } from './MockAuthProvider';
import { getToken } from './token';

// Every API request asks src/auth for the bearer token (null = anonymous).
setAuthTokenGetter(getToken);

if (AUTH_MISCONFIGURED) console.error(`[auth] ${AUTH_MISCONFIGURED_MESSAGE}`);

/**
 * Wrap the root layout with this. With EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY set it is real Clerk
 * (session token in expo-secure-store on native, cookies on web); without it, a demo-user mock.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!CLERK_ENABLED) return <MockAuthProvider>{children}</MockAuthProvider>;
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={tokenCache}>
      <ClerkAuthBridge>{children}</ClerkAuthBridge>
    </ClerkProvider>
  );
}
