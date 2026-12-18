import { Link } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useAuthState } from '../../auth';

export function HeaderSignInButton() {
  const { isLoaded, signedIn } = useAuthState();
  if (!isLoaded || signedIn) return null;
  return (
    <Link href="/sign-in" asChild>
      <Pressable accessibilityRole="button" className="me-4 rounded-full bg-primary px-4 py-1.5">
        <Text className="font-semibold text-onPrimary">Sign in</Text>
      </Pressable>
    </Link>
  );
}
