import { useEffect, useRef } from 'react';
import { Animated, Platform, Text, View } from 'react-native';

type Props = { total: number; toA: number; toB: number; labelA: string; labelB: string };

/** Hero element: sits next to the split bar, bumps when the number changes. */
export function MindChangeCounter({ total, toA, toB, labelA, labelB }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const prev = useRef(total);

  useEffect(() => {
    if (prev.current === total) return;
    prev.current = total;
    const useNativeDriver = Platform.OS !== 'web';
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.25, duration: 150, useNativeDriver }),
      Animated.spring(scale, { toValue: 1, useNativeDriver }),
    ]).start();
  }, [total, scale]);

  return (
    <View
      className="items-center justify-center rounded-2xl border border-border bg-surface px-4 py-3"
      accessibilityLabel={`${total} minds changed`}
    >
      <Animated.Text className="text-4xl font-extrabold text-primary" style={{ transform: [{ scale }] }}>
        {total}
      </Animated.Text>
      <Text className="text-xs font-semibold uppercase text-muted">
        {total === 1 ? 'mind changed' : 'minds changed'}
      </Text>
      <View className="mt-1 flex-row gap-2">
        <Text className="text-xs text-sideA" numberOfLines={1} style={{ writingDirection: 'auto' }}>
          → {labelA} {toA}
        </Text>
        <Text className="text-xs text-sideB" numberOfLines={1} style={{ writingDirection: 'auto' }}>
          → {labelB} {toB}
        </Text>
      </View>
    </View>
  );
}
