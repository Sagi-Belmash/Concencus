import { View } from 'react-native';
import { AUTH_MISCONFIGURED, AUTH_MISCONFIGURED_MESSAGE } from './config';
import { Txt } from '../ui/Txt';

/** Loud on-screen error when the build uses the real API but has no Clerk key. Renders nothing otherwise. */
export function MisconfiguredBanner() {
  if (!AUTH_MISCONFIGURED) return null;
  return (
    <View accessibilityRole="alert" className="mb-4 flex-col gap-1 rounded-[12px] border border-dangerRing bg-dangerTint p-[14px]">
      <Txt size={13} weight="semibold" tone="danger">
        Sign-in is broken on this build
      </Txt>
      <Txt size={12} tone="ink2" auto className="leading-5">
        {AUTH_MISCONFIGURED_MESSAGE}
      </Txt>
    </View>
  );
}
