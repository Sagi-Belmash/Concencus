import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMindChangeToast } from './mindChangeToastStore';

const VISIBLE_MS = 4000;

/** Celebrates a mind change at the bottom of the debate page. */
export function MindChangeToast() {
  const toast = useMindChangeToast((s) => s.toast);
  const hide = useMindChangeToast((s) => s.hide);
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    const useNativeDriver = Platform.OS !== 'web';
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver }).start();
    const t = setTimeout(() => hide(toast.id), VISIBLE_MS);
    return () => clearTimeout(t);
  }, [toast, anim, hide]);

  if (!toast) return null;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });
  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 items-center px-4" style={{ bottom: insets.bottom + 16 }}>
      <Animated.View style={{ width: '100%', alignItems: 'center', opacity: anim, transform: [{ translateY }] }}>
        <Pressable
          onPress={() => hide(toast.id)}
          accessibilityRole="alert"
          className={`w-full max-w-xl rounded-2xl px-4 py-3 ${toast.side === 'A' ? 'bg-sideA' : 'bg-sideB'}`}
        >
          <Text className="text-base font-bold text-onPrimary" style={{ writingDirection: 'auto' }}>
            {toast.message}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}
