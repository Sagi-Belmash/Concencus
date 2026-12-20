import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { percentA } from '../lib/format';
import { Icon } from './Icon';
import { Txt } from './Txt';
import { AnimatedView } from './animated';

export type BarHeight = 6 | 9 | 10;

// Spelled out: Tailwind only builds the class names it can see in the source.
const BOX: Record<BarHeight, string> = {
  6: 'h-[6px] rounded-[4px]',
  9: 'h-[9px] rounded-[5px]',
  10: 'h-[10px] rounded-[6px]',
};
const FILL = {
  solid: { a: 'bg-sideA', b: 'bg-sideB' },
  wash: { a: 'bg-washA', b: 'bg-washB' },
} as const;

export interface SplitBarProps {
  votesA: number;
  votesB: number;
  height?: BarHeight;
  /** `solid` are the real side colours; `wash` is the pale tint for small, quiet bars. */
  tone?: keyof typeof FILL;
  /** Read out by screen readers, e.g. "Remote" and "Office". */
  labels?: [string, string];
  className?: string;
}

/** How the votes split between the two sides. The first segment glides to its new width. */
export function SplitBar({ votesA, votesB, height = 9, tone = 'solid', labels, className = '' }: SplitBarProps) {
  const pct = percentA(votesA, votesB);
  const share = useRef(new Animated.Value(pct)).current;

  useEffect(() => {
    Animated.timing(share, { toValue: pct, duration: 420, easing: Easing.bezier(0.22, 0.9, 0.3, 1), useNativeDriver: false }).start();
  }, [pct, share]);

  return (
    <View className={`flex-row gap-[2px] ${className}`} accessibilityLabel={labels ? `${pct}% ${labels[0]}, ${100 - pct}% ${labels[1]}` : undefined}>
      <AnimatedView className={BOX[height]} style={{ width: share.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }}>
        <View className={`h-full w-full ${FILL[tone].a}`} />
      </AnimatedView>
      <View className={`flex-1 ${BOX[height]} ${FILL[tone].b}`} />
    </View>
  );
}

const ROLL_MS = 560;

/**
 * The number the product is about, so it moves rather than jumps: it rolls to
 * its new value and swells as it lands.
 */
export function MindsCount({
  value,
  size = 28,
  iconSize = 20,
  label = 'minds changed',
  labelTone = 'ink2',
  className = '',
}: {
  value: number;
  size?: 20 | 28 | 34;
  iconSize?: 20 | 22;
  label?: string | null;
  labelTone?: 'ink' | 'ink2' | 'ink3';
  className?: string;
}) {
  const prev = useRef(value);
  const shown = useRef(new Animated.Value(value)).current;
  const [display, setDisplay] = useState(value);
  const bump = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (value === prev.current) return;
    prev.current = value;
    const listener = shown.addListener(({ value: frame }) => setDisplay(Math.round(frame)));
    Animated.sequence([
      Animated.timing(shown, { toValue: value, duration: ROLL_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      // Land with a swell.
      Animated.timing(bump, { toValue: 1.12, duration: 160, useNativeDriver: true }),
      Animated.spring(bump, { toValue: 1, speed: 14, bounciness: 6, useNativeDriver: true }),
    ]).start();
    return () => {
      shown.removeListener(listener);
      shown.stopAnimation();
      bump.stopAnimation();
      bump.setValue(1);
    };
  }, [value, shown, bump]);

  return (
    <View className={`flex-row items-center gap-[10px] ${className}`} accessible={false}>
      <Icon name="swap" size={iconSize} className="text-solid" />
      <AnimatedView style={{ transform: [{ scale: bump }] }}>
        <Txt size={size} weight="semibold" tone="ink" className="tracking-[-0.025em]" style={{ fontVariant: ['tabular-nums'] }}>
          {display.toLocaleString()}
        </Txt>
      </AnimatedView>
      {label ? (
        <Txt size={13} tone={labelTone} numberOfLines={1}>
          {label}
        </Txt>
      ) : null}
    </View>
  );
}
