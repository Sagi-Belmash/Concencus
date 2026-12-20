import { Pressable } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

export interface ActButtonProps {
  icon: IconName;
  /** Read out by screen readers. Shown too, unless `iconOnly`. */
  label: string;
  /** A number beside the icon: the bolt's tally, the reply count. */
  count?: number;
  /** Show only the icon and the count; the label is kept for screen readers. */
  iconOnly?: boolean;
  /** Chosen: the icon is lit and the edge is ink. */
  on?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

/** A small outlined action under an argument: ⚡ 128, 3 replies, This changed my mind. */
export function ActButton({ icon, label, count, iconOnly = false, on = false, disabled = false, onPress }: ActButtonProps) {
  const text = on ? 'text-ink' : 'text-ink2';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}: ${count}`}
      accessibilityState={{ selected: on || undefined, disabled: disabled || undefined }}
      disabled={disabled}
      onPress={onPress}
      className={`h-[30px] flex-row items-center gap-[6px] rounded-[9px] border px-[10px] ${
        on ? 'border-ink bg-raised' : disabled ? 'border-line bg-transparent' : 'border-border bg-transparent'
      } ${disabled ? 'opacity-45' : ''}`}
    >
      <Icon name={icon} size={14} className={text} />
      {count !== undefined ? (
        <Txt size={12} weight={on ? 'semibold' : 'normal'} tone={on ? 'ink' : 'ink2'} className="tabular-nums">
          {count.toLocaleString()}
        </Txt>
      ) : null}
      {iconOnly ? null : (
        <Txt size={12} weight={on ? 'semibold' : 'normal'} tone={on ? 'ink' : 'ink2'}>
          {label}
        </Txt>
      )}
    </Pressable>
  );
}
