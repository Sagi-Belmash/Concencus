import type { Side } from '@consensus/shared';
import { Pressable, Text } from 'react-native';

type Props = { side: Side; nextMindChangeAt: string | null; onPress: () => void };

function hoursLeft(nextAt: string | null): number {
  if (!nextAt) return 0;
  const ms = new Date(nextAt).getTime() - Date.now();
  return ms > 0 ? Math.ceil(ms / 3_600_000) : 0;
}

/** "This changed my mind", shown disabled with the wait time during the 24 h cooldown. */
export function CreditButton({ side, nextMindChangeAt, onPress }: Props) {
  const hours = hoursLeft(nextMindChangeAt);
  const onCooldown = hours > 0;
  const border = side === 'A' ? 'border-sideA' : 'border-sideB';
  const text = side === 'A' ? 'text-sideA' : 'text-sideB';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: onCooldown }}
      disabled={onCooldown}
      onPress={onPress}
      className={`items-center rounded-xl border-2 py-2 ${onCooldown ? 'border-border' : border}`}
    >
      <Text className={`font-bold ${onCooldown ? 'text-muted' : text}`}>This changed my mind</Text>
      {onCooldown && <Text className="text-xs text-muted">You can switch again in {hours}h</Text>}
    </Pressable>
  );
}
