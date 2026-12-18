import { useSignIn, useSignUp } from '@clerk/expo';
import { useState } from 'react';
import { clerkErrorCode, clerkErrorText } from './clerkErrorText';

type Step = 'email' | 'code';
type Mode = 'signIn' | 'signUp';

/**
 * Passwordless email code, sign-in or sign-up in one flow (Clerk Core 3 "future" API).
 * Unknown email → creates the account and verifies it with the same 6-digit code.
 */
export function useEmailCodeSignIn() {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const [step, setStep] = useState<Step>('email');
  const [mode, setMode] = useState<Mode>('signIn');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<boolean>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(clerkErrorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const fail = (e: unknown): false => {
    setError(clerkErrorText(e));
    return false;
  };

  const sendCode = (emailAddress: string) =>
    run(async () => {
      const sent = await signIn.emailCode.sendCode({ emailAddress: emailAddress.trim() });
      if (!sent.error) {
        setMode('signIn');
        setStep('code');
        return true;
      }
      if (clerkErrorCode(sent.error) !== 'form_identifier_not_found') return fail(sent.error);

      const created = await signUp.create({ emailAddress: emailAddress.trim() });
      if (created.error) return fail(created.error);
      const mailed = await signUp.verifications.sendEmailCode();
      if (mailed.error) return fail(mailed.error);
      setMode('signUp');
      setStep('code');
      return true;
    });

  /** Resolves true once the session is active. */
  const verifyCode = (code: string) =>
    run(async () => {
      const trimmed = code.trim();
      if (mode === 'signIn') {
        const verified = await signIn.emailCode.verifyCode({ code: trimmed });
        if (verified.error) return fail(verified.error);
        if (signIn.status !== 'complete') {
          setError('This account needs an extra sign-in step that the app does not support yet. Try Google instead.');
          return false;
        }
        const done = await signIn.finalize();
        return done.error ? fail(done.error) : true;
      }
      const verified = await signUp.verifications.verifyEmailCode({ code: trimmed });
      if (verified.error) return fail(verified.error);
      if (signUp.status !== 'complete') {
        setError('Sign-up needs more details than the app collects. Ask the team to make extra Clerk fields optional.');
        return false;
      }
      const done = await signUp.finalize();
      return done.error ? fail(done.error) : true;
    });

  const restart = () => {
    setStep('email');
    setError(null);
  };

  return { step, busy, error, sendCode, verifyCode, restart };
}
