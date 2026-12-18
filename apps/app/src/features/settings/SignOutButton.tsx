import { Pressable, Text } from 'react-native';

export function SignOutButton({ onSignOut }: { onSignOut: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onSignOut}
      className="self-start rounded-full border border-border px-4 py-2"
    >
      <Text className="font-semibold text-fg">Sign out</Text>
    </Pressable>
  );
}
