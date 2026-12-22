import { useEffect, useRef } from 'react';
import { Animated, I18nManager, Pressable, View } from 'react-native';
import { Txt } from './Txt';
import { AnimatedView } from './animated';

const TRACK_W = 44;
const KNOB = 20;
const PAD = 3;
const TRAVEL = TRACK_W - PAD * 2 - KNOB;

export interface SwitchProps {
  value: boolean;
  onChange: (value: boolean) => void;
  title: string;
  /** A line under the title. */
  hint?: string;
  disabled?: boolean;
}

/** A row with a switch on the end: the title says what it does, the switch says whether it is doing it. */
export function Switch({ value, onChange, title, hint, disabled = false }: SwitchProps) {
  const knob = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(knob, { toValue: value ? 1 : 0, speed: 14, bounciness: 6, useNativeDriver: true }).start();
  }, [value, knob]);

  // The knob travels from the start edge to the end edge, whichever way the language reads.
  const along = knob.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] });
  const travel = I18nManager.isRTL ? Animated.multiply(along, -1) : along;

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={hint ? `${title}. ${hint}` : title}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      className={`flex-row items-center gap-5 py-4 ${disabled ? 'opacity-45' : ''}`}
    >
      <View className="flex-1">
        <Txt size={14} tone="ink" auto>
          {title}
        </Txt>
        {hint ? (
          <Txt size={12} tone="ink3" className="mt-1 leading-[18px]" auto>
            {hint}
          </Txt>
        ) : null}
      </View>
      <View className={`h-[26px] w-[44px] justify-center rounded-[13px] p-[3px] ${value ? 'bg-solid' : 'bg-border'}`}>
        <AnimatedView
          className="h-[20px] w-[20px] rounded-[10px] bg-card"
          style={{ start: PAD, transform: [{ translateX: travel }] }}
        />
      </View>
    </Pressable>
  );
}
