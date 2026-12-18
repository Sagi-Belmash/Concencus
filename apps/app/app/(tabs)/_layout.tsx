import { router, Tabs } from 'expo-router';
import { signInHref, useAuthState } from '../../src/auth';
import { tabScreenOptions } from '../../src/components/tabScreenOptions';
import { HeaderSignInButton } from '../../src/features/feed/HeaderSignInButton';

export default function TabsLayout() {
  const { isLoaded, signedIn } = useAuthState();

  // Signed out, the New and Profile tabs open sign-in on top of the feed instead of switching tabs.
  // While the session is still loading, ignore the tap rather than guess.
  const guardTab = (path: string) => ({
    tabPress: (e: { preventDefault: () => void }) => {
      if (isLoaded && signedIn) return;
      e.preventDefault();
      if (isLoaded) router.push(signInHref(path));
    },
  });

  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: 'Feed', headerTitle: 'Consensus', headerRight: () => <HeaderSignInButton /> }} />
      <Tabs.Screen name="new" options={{ title: 'New debate' }} listeners={guardTab('/new')} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} listeners={guardTab('/profile')} />
    </Tabs>
  );
}
