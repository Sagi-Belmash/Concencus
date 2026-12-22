import { Pressable } from 'react-native';
import { useAuthState } from '../auth';
import { useMe } from '../hooks/useMe';
import { Avatar } from '../ui/Avatar';

/** Your picture. Pressed, it opens the menu under it. */
export function AccountButton({ onPress, open }: { onPress: () => void; open: boolean }) {
  const { signedIn } = useAuthState();
  const me = useMe().data;

  if (!signedIn) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Your account"
      accessibilityState={{ expanded: open }}
      aria-haspopup="menu"
      onPress={onPress}
      className="rounded-[10px]"
    >
      <Avatar url={me?.avatarUrl} name={me?.displayName ?? me?.username ?? ''} size={28} />
    </Pressable>
  );
}
