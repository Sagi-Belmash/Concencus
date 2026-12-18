import type { Side } from '@consensus/shared';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, Text, View } from 'react-native';

export const HOLD_TO_VOTE_MS = 1000;

type Props = {
  side: Side;
  label: string;
  pending: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  onTooShort?: () => void;
  className?: string;
};

export function HoldToVoteButton({ side, label, pending, disabled, onConfirm, onTooShort, className }: Props) {
  const progress = useRef(new Animated.Value(0)).current;
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const confirmedRef = useRef(false);
  const inactive = pending || disabled;

  useEffect(() => () => progress.stopAnimation(), [progress]);

  const pressIn = () => {
    if (inactive) return;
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
    if (inactive) return;
    progress.stopAnimation();
    const complete = readyRef.current;
    readyRef.current = false;
    confirmedRef.current = complete;
    setReady(false);
    Animated.timing(progress, { toValue: 0, duration: 150, useNativeDriver: false }).start();
    if (complete) onConfirm();
    else onTooShort?.();
  };

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Vote ${label}`}
      accessibilityHint="Press and hold for one second, then release to cast your vote"
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'activate' && !inactive && onConfirm()}
      onPressIn={pressIn}
      onPressOut={pressOut}
      onPress={() => {
        if (!confirmedRef.current && !inactive) onTooShort?.();
        confirmedRef.current = false;
      }}
      disabled={inactive}
      className={`min-h-11 flex-row items-center justify-center overflow-hidden rounded-xl px-4 py-2.5 ${
        side === 'B' ? 'bg-sideB' : 'bg-sideA'
      } ${disabled && !pending ? 'opacity-50' : ''} ${className ?? ''}`}
    >
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, width }}>
        <View className="flex-1 bg-onPrimary/30" />
      </Animated.View>
      {pending ? (
        <ActivityIndicator className="text-onPrimary" />
      ) : (
        <View pointerEvents="none">
          <Text className="text-center font-semibold text-onPrimary" style={{ writingDirection: 'auto' }} selectable={false}>
            {ready ? 'Release to vote' : label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
