import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { clerkErrorText } from './clerkErrorText';
import { useEmailCodeSignIn } from './useEmailCodeSignIn';
import { useGoogleSignIn } from './useGoogleSignIn';
import { useSsoCallback } from './useSsoCallback';

const input = 'rounded-xl border border-border bg-surface px-4 py-3 text-base text-fg';
const textStyle = { writingDirection: 'auto' } as const;

type Props = { returnTo: string; ssoCallback: boolean };

/** Real Clerk: email code (sign-in or sign-up) + Continue with Google. */
export function ClerkSignInForm({ returnTo, ssoCallback }: Props) {
  const email = useEmailCodeSignIn();
  const google = useGoogleSignIn();
  const callback = useSsoCallback(ssoCallback, returnTo);
  const [address, setAddress] = useState('');
  const [code, setCode] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  if (ssoCallback && !callback.error) {
    return (
      <View className="items-center gap-3 py-8">
        <ActivityIndicator />
        <Text className="text-muted">Finishing Google sign-in…</Text>
      </View>
    );
  }

  const onGoogle = async () => {
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      await google(returnTo); // success: sign-in screen redirects once signedIn flips
    } catch (e) {
      setGoogleError(clerkErrorText(e));
    } finally {
      setGoogleBusy(false);
    }
  };

  const onVerify = async () => {
    await email.verifyCode(code); // success: sign-in screen redirects once signedIn flips
  };

  const busy = email.busy || googleBusy;
  const error = email.error ?? googleError ?? (callback.error ? clerkErrorText(callback.error) : null);

  return (
    <View className="gap-4">
      <Pressable
        onPress={() => void onGoogle()}
        disabled={busy}
        className="items-center rounded-full border border-border bg-bg px-4 py-3"
        accessibilityRole="button"
      >
        <Text className="font-semibold text-fg">{googleBusy ? 'Opening Google…' : 'Continue with Google'}</Text>
      </Pressable>

      <Text className="text-center text-sm text-muted">or use your email</Text>

      {email.step === 'email' ? (
        <>
          <TextInput
            className={input}
            style={textStyle}
            value={address}
            onChangeText={setAddress}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            inputMode="email"
            onSubmitEditing={() => void email.sendCode(address)}
          />
          <Pressable
            onPress={() => void email.sendCode(address)}
            disabled={busy || address.trim().length === 0}
            className="items-center rounded-full bg-primary px-4 py-3"
            accessibilityRole="button"
          >
            <Text className="font-semibold text-onPrimary">{email.busy ? 'Sending…' : 'Email me a code'}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text className="text-fg" style={textStyle}>
            We sent a 6-digit code to {address.trim()}.
          </Text>
          <TextInput
            className={input}
            style={textStyle}
            value={code}
            onChangeText={setCode}
            placeholder="123456"
            autoComplete="one-time-code"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={6}
            onSubmitEditing={() => void onVerify()}
          />
          <Pressable
            onPress={() => void onVerify()}
            disabled={busy || code.trim().length === 0}
            className="items-center rounded-full bg-primary px-4 py-3"
            accessibilityRole="button"
          >
            <Text className="font-semibold text-onPrimary">{email.busy ? 'Checking…' : 'Sign in'}</Text>
          </Pressable>
          <Pressable onPress={email.restart} disabled={busy} className="items-center py-2" accessibilityRole="button">
            <Text className="text-muted">Use a different email</Text>
          </Pressable>
        </>
      )}

      {error ? (
        <Text className="text-sm text-danger" style={textStyle}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
