import { Link, router, Tabs } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { signInHref, useAuthState } from '../../src/auth';

export default function TabsLayout() {
  const { isLoaded, signedIn } = useAuthState();
  const signedOut = isLoaded && !signedIn;

  // Signed out, the New and Profile tabs open sign-in on top of the feed instead of switching tabs.
  const guardTab = (path: string) => ({
    tabPress: (e: { preventDefault: () => void }) => {
      if (!signedOut) return;
      e.preventDefault();
      router.push(signInHref(path));
    },
  });

  const signInButton = () =>
    signedOut ? (
      <Link href="/sign-in" asChild>
        <Pressable accessibilityRole="button" className="me-4 rounded-full bg-primary px-4 py-1.5">
          <Text className="font-semibold text-onPrimary">Sign in</Text>
        </Pressable>
      </Link>
    ) : null;

  return (
    <Tabs screenOptions={{ headerTitleAlign: 'center' }}>
      <Tabs.Screen name="index" options={{ title: 'Feed', headerTitle: 'Consensus', headerRight: signInButton }} />
      <Tabs.Screen name="new" options={{ title: 'New debate' }} listeners={guardTab('/new')} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} listeners={guardTab('/profile')} />
    </Tabs>
  );
}
