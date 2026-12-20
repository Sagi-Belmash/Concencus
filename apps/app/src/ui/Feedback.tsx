import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, View, type StyleProp, type ViewStyle } from 'react-native';
import { AnimatedView } from './animated';
import { Txt } from './Txt';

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

/** A soft pulsing block in the shape of the thing that is loading. */
export function Skeleton({ className = '', style, children }: { className?: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const pulse = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const step = (toValue: number) =>
      Animated.timing(pulse, { toValue, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(1), step(0.55)]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <AnimatedView className={`bg-raised ${className}`} style={[style, { opacity: pulse }]} accessible={false}>
      {children}
    </AnimatedView>
  );
}

/** The room a feed row takes before it arrives, so nothing moves when it does. */
export function FeedSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <View className="gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="min-h-[150px] flex-row items-stretch gap-[22px] rounded-[16px] border border-line bg-card px-6 py-5">
          <View className="flex-[0_0_43%] flex-col justify-center gap-[11px]">
            <Skeleton className="h-[9px] w-[32%] rounded-[6px]" />
            <Skeleton className="h-[18px] w-[88%] rounded-[6px]" />
            <Skeleton className="h-[12px] w-[66%] rounded-[6px]" />
          </View>
          <View className="flex-1 flex-row gap-[10px] py-5">
            <Skeleton className="flex-1 rounded-[16px]" />
            <Skeleton className="flex-1 rounded-[16px]" />
          </View>
        </View>
      ))}
    </View>
  );
}

/** A page on its way: the spinner alone, with a word for anyone waiting. */
export function Loading({ label }: { label?: string }) {
  return (
    <View className="flex-1 flex-col items-center justify-center gap-3 p-10">
      <Spinner size={18} />
      {label ? (
        <Txt size={13} tone="ink3">
          {label}
        </Txt>
      ) : null}
    </View>
  );
}
