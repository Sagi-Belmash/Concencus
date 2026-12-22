import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Icon } from './Icon';
import { Txt } from './Txt';
import { AnimatedView } from './animated';

const ROLL_MS = 560;
/** The bigger the number, the tighter it sits. Spelled out: Tailwind only builds the class names it can see. */
const TRACK: Record<20 | 28 | 34, string> = { 20: 'tracking-[-0.02em]', 28: 'tracking-[-0.02em]', 34: 'tracking-[-0.025em]' };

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
    // Left open to screen readers: on the feed this line is the only place the number is said.
    <View className={`flex-row items-center gap-[10px] ${className}`}>
      <Icon name="swap" size={iconSize} className="text-solid" />
      <AnimatedView style={{ transform: [{ scale: bump }] }}>
        <Txt size={size} weight="semibold" tone="ink" className={TRACK[size]} style={{ fontVariant: ['tabular-nums'] }}>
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
