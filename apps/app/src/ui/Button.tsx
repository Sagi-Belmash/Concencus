import { useRef, useState } from 'react';
import { Animated, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { motion } from '@consensus/ui';
import { Icon, type IconName } from './Icon';
import { Spinner, type SpinnerTone } from './Spinner';
import { Txt, type Tone, type Weight } from './Txt';
import { AnimatedPressable } from './animated';
import { webStyle } from './webStyles';


export type ButtonVariant = 'solid' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';
/** Where the button sits across its row. A stack stretches what it holds, so a button keeps to the start there; a bar that centres its items wants it centred. */
export type ButtonAlign = 'start' | 'center';

// Every table is spelled out: Tailwind only builds the class names it can see in the source.
const SELF: Record<ButtonAlign, string> = { start: 'self-start', center: 'self-center' };
const BOX: Record<ButtonSize, string> = {
  sm: 'h-[30px] rounded-[9px] px-[10px] gap-[6px]',
  md: 'h-[34px] rounded-[9px] px-[14px] gap-[7px]',
  lg: 'h-[38px] rounded-[10px] px-4 gap-2',
  xl: 'h-[40px] rounded-[10px] px-[18px] gap-2',
};
const TEXT: Record<ButtonSize, 12 | 13 | 14> = { sm: 12, md: 13, lg: 13, xl: 14 };
/** The prototype's weights: a call to action in a bar is bold, the buttons in a sheet are plain, and a page's two ways forward sit between. */
const WEIGHT: Record<ButtonVariant, Record<ButtonSize, Weight>> = {
  solid: { sm: 'semibold', md: 'semibold', lg: 'normal', xl: 'medium' },
  outline: { sm: 'normal', md: 'normal', lg: 'normal', xl: 'medium' },
  ghost: { sm: 'normal', md: 'normal', lg: 'normal', xl: 'medium' },
  danger: { sm: 'normal', md: 'normal', lg: 'normal', xl: 'medium' },
};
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
  align?: ButtonAlign;
  weight?: Weight;
  icon?: IconName;
  /** Working: shows a spinner and ignores presses. The colour stays, so the button does not read as unavailable. */
  busy?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/** Every action gets feedback: the button dips under the finger and springs back; an ink button blooms under the pointer. */
export function Button({
  label,
  variant = 'outline',
  size = 'md',
  align = 'start',
  weight = WEIGHT[variant][size],
  icon,
  busy = false,
  disabled,
  className = '',
  style,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...rest
}: ButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);
  const off = disabled || busy;
  // An ink button blooms rather than glows: it rises a pixel and casts a shadow of its own colour.
  const blooms = variant === 'solid' && !off;
  const dip = variant === 'solid' ? 0.985 : 0.97;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || undefined, busy: busy || undefined }}
      disabled={off}
      onPressIn={(e) => {
        if (!off) Animated.timing(scale, { toValue: dip, duration: 120, useNativeDriver: true }).start();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        Animated.spring(scale, { toValue: 1, friction: 6, tension: 180, useNativeDriver: true }).start();
        onPressOut?.(e);
      }}
      onHoverIn={(e) => {
        setHovered(true);
        if (blooms) Animated.timing(lift, { toValue: -1, duration: motion.snappyMs, useNativeDriver: true }).start();
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        setHovered(false);
        Animated.timing(lift, { toValue: 0, duration: 160, useNativeDriver: true }).start();
        onHoverOut?.(e);
      }}
      className={`flex-row items-center justify-center ${SELF[align]} ${BOX[size]} ${FILL[variant]} ${
        blooms && hovered ? 'shadow-bloom' : ''
      } ${disabled ? 'opacity-45' : ''} ${className}`}
      style={[webStyle({ transition: 'box-shadow 300ms ease' }), style, { transform: [{ translateY: lift }, { scale }] }]}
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
