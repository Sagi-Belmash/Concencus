import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthState } from '../src/auth';
import { ClerkSignInForm } from '../src/auth/ClerkSignInForm';
import { DemoSignIn } from '../src/auth/DemoSignIn';
import { MisconfiguredBanner } from '../src/auth/MisconfiguredBanner';
import { afterSignInPath } from '../src/auth/returnTo';

export default function SignInScreen() {
  const params = useLocalSearchParams<{ returnTo?: string; sso?: string }>();
  const { isLoaded, signedIn, isMock } = useAuthState();
  const returnTo = afterSignInPath(params.returnTo);
  const ssoCallback = params.sso === 'callback';

  if (isLoaded && signedIn && !ssoCallback) return <Redirect href={returnTo} />;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView contentContainerClassName="mx-auto w-full max-w-md flex-grow justify-center gap-6 p-6">
        <View className="gap-2">
          <Text className="text-3xl font-bold text-fg">Consensus</Text>
          <Text className="text-base text-muted">Sign in to vote, argue, and tell people when they changed your mind.</Text>
        </View>
        <MisconfiguredBanner />
        {isMock ? <DemoSignIn /> : <ClerkSignInForm returnTo={returnTo} ssoCallback={ssoCallback} />}
      </ScrollView>
    </SafeAreaView>
  );
}
