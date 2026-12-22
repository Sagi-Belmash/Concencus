import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { percentA } from '../lib/format';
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

  // Both parts grow by their share of the room that is left after the gap, as the prototype's
  // flex-grow does, so a 100 / 0 split fills the row exactly and never runs past it.
  const shareB = share.interpolate({ inputRange: [0, 100], outputRange: [100, 0] });

  return (
    <View className={`flex-row gap-[2px] ${className}`} accessibilityLabel={labels ? `${pct}% ${labels[0]}, ${100 - pct}% ${labels[1]}` : undefined}>
      <AnimatedView className={BOX[height]} style={{ flexGrow: share, flexBasis: 0 }}>
        <View className={`h-full w-full ${FILL[tone].a}`} />
      </AnimatedView>
      <AnimatedView className={BOX[height]} style={{ flexGrow: shareB, flexBasis: 0 }}>
        <View className={`h-full w-full ${FILL[tone].b}`} />
      </AnimatedView>
    </View>
  );
}
