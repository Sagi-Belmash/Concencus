import { Pressable } from 'react-native';
import { Txt } from '../ui/Txt';
import { webStyle } from '../ui/webStyles';

/** One line of the account menu: where you can go from your picture. */
export function MenuRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="menuitem"
      onPress={onPress}
      className="rounded-[9px] px-[10px] py-[9px] hover:bg-raised"
      // Touch reads as a hover: the same raised fill, no movement of its own.
      style={({ pressed }) => (pressed ? webStyle({ backgroundColor: 'var(--raised)' }) : undefined)}
    >
      <Txt size={13} tone="ink">
        {label}
      </Txt>
    </Pressable>
  );
}
