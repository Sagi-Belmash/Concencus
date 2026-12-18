import { Redirect, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useAuthState } from './AuthContext';
import { signInHref } from './returnTo';

/**
 * Screen guard: wrap a whole screen that needs a user (settings, create debate, profile edit).
 * Waits for the session to restore, then redirects to /sign-in?returnTo=<this screen>.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isLoaded, signedIn } = useAuthState();
  const pathname = usePathname();

  if (!isLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-bg">
        <ActivityIndicator />
      </View>
    );
  }
  if (!signedIn) return <Redirect href={signInHref(pathname)} />;
  return <>{children}</>;
}
