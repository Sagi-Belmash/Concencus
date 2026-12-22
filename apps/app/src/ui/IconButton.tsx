import { useRef } from 'react';
import { Animated, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { AnimatedPressable } from './animated';


export type IconButtonSize = 30 | 32 | 34;

// Spelled out: Tailwind only builds the class names it can see in the source.
const BOX: Record<IconButtonSize, string> = {
  30: 'h-[30px] w-[30px] rounded-[8px]',
  32: 'h-[32px] w-[32px] rounded-[9px]',
  34: 'h-[34px] w-[34px] rounded-[9px]',
};
const TONE = {
  ink: 'text-ink',
  ink2: 'text-ink2',
  ink3: 'text-ink3',
  solid: 'text-solid',
  onSolid: 'text-onSolid',
  onA: 'text-onA',
} as const;
export type IconButtonTone = keyof typeof TONE;

export interface IconButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  icon: IconName;
  /** Read out by screen readers; never shown. */
  label: string;
  size?: IconButtonSize;
  /** `outline` draws the border, `solid` fills with ink. */
  look?: 'ghost' | 'outline' | 'solid';
  tone?: IconButtonTone;
  pressed?: boolean;
  /** It did what it says, and says so on itself: a block of ink for a moment after a share, for as long as a save lasts. */
  did?: boolean;
  /** Painted rather than outlined: a bookmark on a saved debate. */
  filled?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/** A square control that says what it does with a picture instead of a word. */
export function IconButton({
  icon,
  label,
  size = 34,
  look = 'outline',
  tone = 'ink2',
  pressed,
  did = false,
  filled = false,
  className = '',
  style,
  ...rest
}: IconButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const box = did
    ? 'border-ink bg-solid'
    : look === 'outline'
      ? 'border border-border bg-transparent'
      : look === 'solid'
        ? 'bg-solid'
        : 'bg-transparent';

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={pressed === undefined ? undefined : { selected: pressed }}
      onPressIn={() => Animated.timing(scale, { toValue: 0.93, duration: 120, useNativeDriver: true }).start()}
      onPressOut={() => Animated.spring(scale, { toValue: 1, friction: 6, tension: 180, useNativeDriver: true }).start()}
      // Up to 34px drawn; the press reaches 6px further out, to the 44 a finger needs.
      hitSlop={6}
      className={`items-center justify-center ${BOX[size]} ${box} ${className}`}
      style={[style, { transform: [{ scale }] }]}
      {...rest}
    >
      <Icon name={icon} size={size >= 32 ? 16 : 14} filled={filled} className={did ? TONE.onSolid : TONE[tone]} />
    </AnimatedPressable>
  );
}
