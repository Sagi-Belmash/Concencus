import { Pressable } from 'react-native';
import { Icon, type IconName } from '../../ui/Icon';
import { Txt } from '../../ui/Txt';

type Props = {
  icon: IconName;
  label: string;
  /** In red: the line that takes something away. */
  danger?: boolean;
  /** Waiting for the server: it cannot be pressed again, and says so. */
  busy?: boolean;
  onPress: () => void;
};

/** One line of a small menu: an icon, a label, and what pressing it does. */
export function MenuRow({ icon, label, danger = false, busy = false, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: busy || undefined, busy: busy || undefined }}
      disabled={busy}
      onPress={onPress}
      hitSlop={3}
      className="h-[38px] flex-row items-center gap-[10px] rounded-[9px] px-3"
    >
      <Icon name={icon} size={15} className={danger ? 'text-danger' : 'text-ink2'} />
      <Txt size={13} tone={danger ? 'danger' : 'ink'} auto>
        {label}
      </Txt>
    </Pressable>
  );
}
