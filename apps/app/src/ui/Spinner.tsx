import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { AnimatedView } from './animated';

const DURATION = 620;

export type SpinnerTone = 'ink' | 'ink2' | 'onA' | 'danger';

// Spelled out: Tailwind only builds the class names it can see in the source.
const RING: Record<SpinnerTone, string> = {
  ink: 'border-ink border-t-transparent',
  ink2: 'border-ink2 border-t-transparent',
  onA: 'border-onA border-t-transparent',
  danger: 'border-danger border-t-transparent',
};

/** A small ring with its top left open, turning: a control is working. */
export function Spinner({ tone = 'ink2', size = 13 }: { tone?: SpinnerTone; size?: number }) {
  const turn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(turn, { toValue: 1, duration: DURATION, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [turn]);

  return (
    <AnimatedView
      className={`rounded-full border-[1.5px] ${RING[tone]}`}
      style={{
        width: size,
        height: size,
        transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}
      accessible={false}
    />
  );
}
