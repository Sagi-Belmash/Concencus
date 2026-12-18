import { mockMe } from '@consensus/shared/mocks';
import { Pressable, Text, View } from 'react-native';
import { useAuthState } from './AuthContext';

/** No Clerk key configured: one tap signs in as the mock fixture user (sign-in screen then redirects). */
export function DemoSignIn() {
  const { signInDemo } = useAuthState();
  const me = mockMe();

  const onPress = () => signInDemo?.();

  return (
    <View className="gap-4">
      <Text className="text-muted" style={{ writingDirection: 'auto' }}>
        Sign-in is not configured on this build (no Clerk key), so you can use the demo account.
      </Text>
      <Pressable onPress={onPress} className="items-center rounded-full bg-primary px-4 py-3" accessibilityRole="button">
        <Text className="font-semibold text-onPrimary">Continue as demo user (@{me.username})</Text>
      </Pressable>
    </View>
  );
}
