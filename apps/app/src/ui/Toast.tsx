import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { create } from 'zustand';
import { motion } from '@consensus/ui';
import { Txt, type Tone } from './Txt';
import { AnimatedView } from './animated';

type ToastTone = Extract<Tone, 'ink' | 'sideA' | 'sideB'>;

interface ToastState {
  message: string | null;
  tone: ToastTone;
  /** Bumped for every message so two in a row both restart the clock. */
  serial: number;
  show: (message: string, tone?: ToastTone) => void;
  hide: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  tone: 'ink',
  serial: 0,
  show: (message, tone = 'ink') => set((state) => ({ message, tone, serial: state.serial + 1 })),
  hide: () => set({ message: null }),
}));

/** A short line at the bottom of the screen. It answers the press, it does not interrupt. */
export function toast(message: string, tone: ToastTone = 'ink') {
  useToastStore.getState().show(message, tone);
}

// Spelled out: Tailwind only builds the class names it can see in the source.
const PILL: Record<ToastTone, { bg: string; tone: Tone }> = {
  ink: { bg: 'bg-solid', tone: 'onA' },
  sideA: { bg: 'bg-sideA', tone: 'onA' },
  sideB: { bg: 'bg-sideB', tone: 'onB' },
};

const TRAVEL = 16;

/** Rendered once, at the root. Reads the store and shows whatever is there. */
export function ToastHost() {
  const message = useToastStore((state) => state.message);
  const tone = useToastStore((state) => state.tone);
  const serial = useToastStore((state) => state.serial);
  const hide = useToastStore((state) => state.hide);
  const shown = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) {
      Animated.timing(shown, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: true }).start();
      return;
    }
    Animated.spring(shown, { toValue: 1, speed: 18, bounciness: 8, useNativeDriver: true }).start();
    const timer = setTimeout(hide, motion.toastMs);
    return () => clearTimeout(timer);
  }, [message, serial]); // `serial` restarts the clock for a message that repeats the last one.

  if (!message) return null;

  return (
    <View className="absolute left-0 right-0 bottom-7 z-50 items-center" pointerEvents="none" accessibilityLiveRegion="polite">
      <AnimatedView
        className={`max-w-[92%] flex-row items-center rounded-[10px] px-4 py-[11px] shadow-menu ${PILL[tone].bg}`}
        style={{
          opacity: shown,
          transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [TRAVEL, 0] }) }],
        }}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Txt size={13} tone={PILL[tone].tone} auto>
          {message}
        </Txt>
      </AnimatedView>
    </View>
  );
}
