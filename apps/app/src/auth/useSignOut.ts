import { router } from 'expo-router';
import { useCallback } from 'react';
import { useAuthState } from './AuthContext';

/** For the settings screen: signs out, clears cached data and goes back to the feed. */
export function useSignOut(): () => Promise<void> {
  const { signOut } = useAuthState();
  return useCallback(async () => {
    await signOut();
    router.replace('/');
  }, [signOut]);
}
