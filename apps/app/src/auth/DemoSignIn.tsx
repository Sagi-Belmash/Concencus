import { mockMe } from '@consensus/shared/mocks';
import { View } from 'react-native';
import { useAuthState } from './AuthContext';
import { Button } from '../ui/Button';
import { Txt } from '../ui/Txt';

/** No Clerk key configured: one tap signs in as the mock fixture user (sign-in screen then redirects). */
export function DemoSignIn() {
  const { signInDemo } = useAuthState();
  const me = mockMe();

  return (
    <View className="flex-col gap-4">
      <Txt size={13} tone="ink2" auto className="leading-5">
        Sign-in is not configured on this build (no Clerk key), so you can use the demo account.
      </Txt>
      <Button
        label={`Continue as demo user (@${me.username})`}
        variant="solid"
        size="lg"
        onPress={() => signInDemo?.()}
        className="w-full"
      />
    </View>
  );
}
