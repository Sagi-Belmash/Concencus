import { useRef } from 'react';
import { Animated, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Spinner, type SpinnerTone } from './Feedback';
import { Txt, type Tone, type Weight } from './Txt';
import { AnimatedPressable } from './animated';


export type ButtonVariant = 'solid' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

// Every table is spelled out: Tailwind only builds the class names it can see in the source.
const BOX: Record<ButtonSize, string> = {
  sm: 'h-[30px] rounded-[9px] px-[10px] gap-[6px]',
  md: 'h-[34px] rounded-[9px] px-[14px] gap-[7px]',
  lg: 'h-[38px] rounded-[10px] px-4 gap-2',
};
const TEXT: Record<ButtonSize, 12 | 13> = { sm: 12, md: 13, lg: 13 };
const FILL: Record<ButtonVariant, string> = {
  solid: 'bg-solid',
  outline: 'border border-border bg-transparent',
  ghost: 'bg-transparent',
  danger: 'border border-dangerRing bg-transparent',
};
const TONE: Record<ButtonVariant, Tone> = { solid: 'onA', outline: 'ink2', ghost: 'ink2', danger: 'danger' };
const TONE_CLASS: Record<ButtonVariant, string> = {
  solid: 'text-onA',
  outline: 'text-ink2',
  ghost: 'text-ink2',
  danger: 'text-danger',
};
const SPINNER: Record<ButtonVariant, SpinnerTone> = { solid: 'onA', outline: 'ink2', ghost: 'ink2', danger: 'danger' };

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  weight?: Weight;
  icon?: IconName;
  /** Working: shows a spinner and ignores presses. */
  busy?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/** Every action gets feedback: the button dips under the finger and springs back. */
export function Button({
  label,
  variant = 'outline',
  size = 'md',
  weight = 'semibold',
  icon,
  busy = false,
  disabled,
  className = '',
  style,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const off = disabled || busy;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPressIn={(e) => {
        if (!off) Animated.timing(scale, { toValue: 0.97, duration: 120, useNativeDriver: true }).start();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        Animated.spring(scale, { toValue: 1, friction: 6, tension: 180, useNativeDriver: true }).start();
        onPressOut?.(e);
      }}
      className={`flex-row items-center justify-center self-start ${BOX[size]} ${FILL[variant]} ${off ? 'opacity-45' : ''} ${className}`}
      style={[style, { transform: [{ scale }] }]}
      {...rest}
    >
      {busy ? (
        <Spinner tone={SPINNER[variant]} />
      ) : icon ? (
        <Icon name={icon} size={size === 'sm' ? 14 : 15} className={TONE_CLASS[variant]} />
      ) : null}
      <Txt size={TEXT[size]} weight={weight} tone={TONE[variant]} numberOfLines={1}>
        {label}
      </Txt>
    </AnimatedPressable>
  );
}
