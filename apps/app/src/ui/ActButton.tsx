import { useRef } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import type { Side } from '@consensus/shared';
import { Icon, type IconName } from './Icon';
import { Txt, type Tone } from './Txt';
import { AnimatedPressable } from './animated';
import { webStyle } from './webStyles';

/** Pressed for a side, the button is a block of that side's colour: its fill, its edge, and a ring of the colour made to go with it. */
const BLOCK: Record<Side, string> = { A: 'border-sideA bg-sideA', B: 'border-sideBEdge bg-sideB' };
const BLOCK_TONE: Record<Side, Tone> = { A: 'onA', B: 'solid' };
const BLOCK_ICON: Record<Side, string> = { A: 'text-onA', B: 'text-solid' };
const BLOCK_RING: Record<Side, string> = { A: 'var(--ringA)', B: 'var(--ringB)' };

export interface ActButtonProps {
  icon: IconName;
  /** Read out by screen readers. Shown too, unless `iconOnly`. */
  label: string;
  /** A number beside the icon: the bolt's tally, the reply count. */
  count?: number;
  /** Show only the icon and the count; the label is kept for screen readers. */
  iconOnly?: boolean;
  /** Chosen: the icon is lit and the edge is ink, or, with a `side`, the whole button is that side's colour. */
  on?: boolean;
  /** The side a chosen state belongs to: the helpful bolt under an argument. */
  side?: Side;
  disabled?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
}

/** A small outlined action under an argument: ⚡ 128, 3 replies, This changed my mind. */
export function ActButton({ icon, label, count, iconOnly = false, on = false, side, disabled = false, className = '', style, onPress }: ActButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const block = on && side !== undefined;
  const edge = block ? BLOCK[side] : disabled ? 'border-line' : on ? 'border-ink' : 'border-border';
  const tone: Tone = block ? BLOCK_TONE[side] : on ? 'ink' : 'ink2';
  const iconTone = block ? BLOCK_ICON[side] : on ? 'text-ink' : 'text-ink2';

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}: ${count}`}
      accessibilityState={{ selected: on || undefined, disabled: disabled || undefined }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => Animated.timing(scale, { toValue: 0.93, duration: 120, useNativeDriver: true }).start()}
      onPressOut={() => Animated.spring(scale, { toValue: 1, friction: 6, tension: 180, useNativeDriver: true }).start()}
      // 30px drawn; the press reaches 7px further out, to the 44 a finger needs.
      hitSlop={7}
      className={`h-[30px] flex-row items-center gap-[6px] rounded-[9px] border px-[10px] ${edge} ${block ? '' : 'bg-transparent'} ${
        block || disabled ? '' : 'hover:bg-raised'
      } ${disabled ? 'opacity-45' : ''} ${className}`}
      style={[
        block ? webStyle({ boxShadow: `0 0 0 3px ${BLOCK_RING[side]}`, transition: 'background-color .22s ease, color .22s ease, border-color .22s ease, box-shadow .22s ease' }) : null,
        style,
        { transform: [{ scale }] },
      ]}
    >
      <Icon name={icon} size={14} filled={block} className={iconTone} />
      {count !== undefined ? (
        <Txt size={12} tone={tone} className="tabular-nums">
          {count.toLocaleString()}
        </Txt>
      ) : null}
      {iconOnly ? null : (
        <Txt size={12} tone={tone}>
          {label}
        </Txt>
      )}
    </AnimatedPressable>
  );
}
