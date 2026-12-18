import type { Side } from '@consensus/shared';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, Text, View } from 'react-native';

export const HOLD_TO_VOTE_MS = 1000;

type Props = {
  side: Side;
  pending: boolean;
  onConfirm: () => void;
  onTooShort?: () => void;
  className?: string;
};

export function HoldToVoteButton({ side, pending, onConfirm, onTooShort, className }: Props) {
  const progress = useRef(new Animated.Value(0)).current;
  const [holding, setHolding] = useState(false);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);

  useEffect(() => () => progress.stopAnimation(), [progress]);

  const reset = () => {
    readyRef.current = false;
    setReady(false);
    setHolding(false);
    Animated.timing(progress, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  };

  const pressIn = () => {
    if (pending) return;
    setHolding(true);
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: HOLD_TO_VOTE_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!finished) return;
      readyRef.current = true;
      setReady(true);
    });
  };

  const pressOut = () => {
    if (pending) return;
    progress.stopAnimation();
    const complete = readyRef.current;
    reset();
    if (complete) onConfirm();
    else onTooShort?.();
  };

  const label = ready ? 'Release to vote' : holding ? 'Keep holding…' : 'Hold to vote';
  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Hold to vote"
      accessibilityHint="Press and hold for one second, then release to cast your vote"
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'activate' && !pending && onConfirm()}
      onPressIn={pressIn}
      onPressOut={pressOut}
      disabled={pending}
      className={`min-h-11 flex-row items-center justify-center overflow-hidden rounded-xl px-4 py-2.5 ${
        side === 'B' ? 'bg-sideB' : 'bg-sideA'
      } ${className ?? ''}`}
    >
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, width }}>
        <View className="flex-1 bg-onPrimary/30" />
      </Animated.View>
      {pending ? (
        <ActivityIndicator className="text-onPrimary" />
      ) : (
        <View pointerEvents="none">
          <Text className="text-center font-semibold text-onPrimary" selectable={false}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
