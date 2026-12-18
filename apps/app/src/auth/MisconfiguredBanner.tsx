import { Text, View } from 'react-native';
import { AUTH_MISCONFIGURED, AUTH_MISCONFIGURED_MESSAGE } from './config';

/** Loud on-screen error when the build uses the real API but has no Clerk key. Renders nothing otherwise. */
export function MisconfiguredBanner() {
  if (!AUTH_MISCONFIGURED) return null;
  return (
    <View accessibilityRole="alert" className="gap-1 rounded-2xl border-2 border-danger bg-surface p-4">
      <Text className="font-bold text-danger">Sign-in is broken on this build</Text>
      <Text className="text-sm text-fg" style={{ writingDirection: 'auto' }}>
        {AUTH_MISCONFIGURED_MESSAGE}
      </Text>
    </View>
  );
}
