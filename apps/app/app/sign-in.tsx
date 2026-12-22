import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Head from 'expo-router/head';
import { Pressable, View } from 'react-native';
import { useAuthState } from '../src/auth';
import { ClerkSignInForm } from '../src/auth/ClerkSignInForm';
import { DemoSignIn } from '../src/auth/DemoSignIn';
import { MisconfiguredBanner } from '../src/auth/MisconfiguredBanner';
import { afterSignInPath } from '../src/auth/returnTo';
import { BrandArrows } from '../src/ui/BrandArrows';
import { Logo } from '../src/ui/Logo';
import { Txt } from '../src/ui/Txt';
import { panelLightStyle, pointerStyle, webStyle } from '../src/ui/webStyles';

/** The way in: the mark, one line about why, and the panel with the ways to sign in. */
export default function SignInScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ returnTo?: string; sso?: string }>();
  const { isLoaded, signedIn, isMock } = useAuthState();
  const returnTo = afterSignInPath(params.returnTo);
  const ssoCallback = params.sso === 'callback';

  if (isLoaded && signedIn && !ssoCallback) return <Redirect href={returnTo} />;

  return (
    <View className="flex-1 flex-col items-center justify-center overflow-hidden bg-ground px-6 py-10">
      <Head>
        <title>Sign in · Consensus</title>
      </Head>
      <View className="absolute top-0 bottom-0 left-0 right-0 items-center justify-center" pointerEvents="none" accessible={false} style={{ opacity: 0.12 }}>
        <BrandArrows width={620} />
      </View>
      <View className="relative w-full max-w-[396px] flex-col items-center gap-4">
        <Logo height={30} />
        <Txt size={24} weight="semibold" tone="ink" auto className="tracking-[-0.02em]">
          Welcome back
        </Txt>
        <Txt size={14} tone="ink2" auto className="text-center leading-5">
          Sign in to take a side, or change one.
        </Txt>
        <View
          className="w-full rounded-[16px] border border-line bg-card p-6 shadow-card"
          style={[panelLightStyle(), webStyle({ backdropFilter: 'blur(14px)' })]}
        >
          <MisconfiguredBanner />
          {isMock ? <DemoSignIn /> : <ClerkSignInForm returnTo={returnTo} ssoCallback={ssoCallback} />}
        </View>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.replace(returnTo)}
          className="rounded-[9px] px-3 py-2"
          style={pointerStyle(true)}
        >
          <Txt size={13} tone="ink2">
            Or look around first
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}
