import { useEffect, useRef } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { netMindShift } from '../../lib/format';

type Props = { toA: number; toB: number; labelA: string; labelB: string; fullWidth?: boolean };

/** Hero element: net minds changed and which side they moved toward. Bumps on every change. */
export function MindChangeCounter({ toA, toB, labelA, labelB, fullWidth = false }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const prev = useRef(toA + toB);
  const { net, toward } = netMindShift(toA, toB);

  useEffect(() => {
    if (prev.current === toA + toB) return;
    prev.current = toA + toB;
    const useNativeDriver = Platform.OS !== 'web';
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.25, duration: 150, useNativeDriver }),
      Animated.spring(scale, { toValue: 1, useNativeDriver }),
    ]).start();
  }, [toA, toB, scale]);

  const color = toward === 'A' ? 'text-sideA' : toward === 'B' ? 'text-sideB' : 'text-muted';
  const towardText = toward === 'A' ? `toward ${labelA}` : toward === 'B' ? `toward ${labelB}` : 'no net shift';

  return (
    <View
      className={`${fullWidth ? 'w-full' : 'max-w-40'} items-center justify-center rounded-2xl border border-border bg-bg px-4 py-3`}
      accessibilityLabel={`${net} ${net === 1 ? 'mind changer' : 'mind changers'}, ${towardText}`}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Text className={`text-4xl font-extrabold ${color}`}>{net}</Text>
      </Animated.View>
      <Text className="text-xs font-semibold uppercase text-muted">
        {net === 1 ? 'mind changer' : 'mind changers'}
      </Text>
      <Text
        className={`mt-1 text-center text-xs font-semibold ${color}`}
        numberOfLines={2}
        style={{ writingDirection: 'auto' }}
      >
        {towardText}
      </Text>
    </View>
  );
}
