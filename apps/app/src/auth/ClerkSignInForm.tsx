import { useState } from 'react';
import { View } from 'react-native';
import { clerkErrorText } from './clerkErrorText';
import { useEmailCodeSignIn } from './useEmailCodeSignIn';
import { useGoogleSignIn } from './useGoogleSignIn';
import { useSsoCallback } from './useSsoCallback';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { Loading } from '../ui/Feedback';
import { Txt } from '../ui/Txt';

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
    return <Loading label="Finishing Google sign-in…" />;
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
    <View className="flex-col gap-4">
      <Button
        label={googleBusy ? 'Opening Google…' : 'Continue with Google'}
        variant="outline"
        size="lg"
        busy={googleBusy}
        disabled={busy}
        onPress={() => void onGoogle()}
        className="w-full"
      />

      <View className="flex-row items-center gap-3">
        <View className="h-[1px] flex-1 bg-line" />
        <Txt size={12} tone="ink3">
          or use your email
        </Txt>
        <View className="h-[1px] flex-1 bg-line" />
      </View>

      {email.step === 'email' ? (
        <>
          <Field
            label="Email"
            value={address}
            onChangeText={setAddress}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            inputMode="email"
            onSubmitEditing={() => void email.sendCode(address)}
          />
          <Button
            label={email.busy ? 'Sending…' : 'Email me a code'}
            variant="solid"
            size="lg"
            busy={email.busy}
            disabled={busy || address.trim().length === 0}
            onPress={() => void email.sendCode(address)}
            className="w-full"
          />
        </>
      ) : (
        <>
          <Txt size={13} tone="ink2" auto className="leading-5">
            We sent a 6-digit code to {address.trim()}.
          </Txt>
          <Field
            label="Code"
            value={code}
            onChangeText={setCode}
            placeholder="123456"
            autoComplete="one-time-code"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={6}
            onSubmitEditing={() => void onVerify()}
          />
          <Button
            label={email.busy ? 'Checking…' : 'Sign in'}
            variant="solid"
            size="lg"
            busy={email.busy}
            disabled={busy || code.trim().length === 0}
            onPress={() => void onVerify()}
            className="w-full"
          />
          <Button label="Use a different email" variant="ghost" disabled={busy} onPress={email.restart} />
        </>
      )}

      {error ? (
        <Txt size={12} tone="danger" auto>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}
