import { forwardRef, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, TextInput, View, type KeyboardTypeOptions, type ReturnKeyTypeOptions, type TextInputInstance, type TextInputProps } from 'react-native';
import { useUnstableNativeVariable } from 'nativewind';
import { AnimatedView } from './animated';
import { Txt } from './Txt';

const FIELD_HEIGHT = 40;
const FLOAT_MS = 180;

export interface FieldProps extends Omit<TextInputProps, 'style' | 'value' | 'onChangeText' | 'placeholder'> {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** A line under the field for somebody already typing. It stays when there is an error too. */
  hint?: string;
  /** Shown in red under the field; the field's edge turns red too. */
  error?: string;
  multiline?: boolean;
  /** Height in px of a one-line field. A size given through `className` would only fight the one the field sets itself. */
  height?: number;
  keyboardType?: KeyboardTypeOptions;
  returnKeyType?: ReturnKeyTypeOptions;
  className?: string;
}

/**
 * A field whose label climbs into its border instead of taking a line above it.
 * Resting, it sits where the text will go; once there is a focus or a value it
 * floats up and shrinks, so the field is only ever as tall as one row.
 */
export const Field = forwardRef<TextInputInstance, FieldProps>(function Field(
  { label, value, onChangeText, placeholder, hint, error, multiline = false, height, className = '', ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  // The placeholder colour is a plain prop, not a style, so it cannot hold a
  // variable on native: read the token's value instead.
  const nativeText3 = useUnstableNativeVariable('--text3');
  const placeholderColor = Platform.OS === 'web' ? 'var(--text3)' : nativeText3;
  // A multi-line field is tall from the start, so its label never rests inside it.
  const floated = multiline || focused || value.length > 0;
  const restTop = multiline ? 0 : (height ?? FIELD_HEIGHT) / 2;
  const top = useRef(new Animated.Value(restTop)).current;

  useEffect(() => {
    Animated.timing(top, {
      toValue: floated ? 0 : restTop,
      duration: FLOAT_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [floated, restTop, top]);

  const edge = error ? 'border-danger' : focused ? 'border-sideA' : 'border-border';

  return (
    <View className="relative">
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        // The label says what the field is, so the example only appears once it is being typed in.
        placeholder={focused ? placeholder : undefined}
        placeholderTextColor={placeholderColor}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        accessibilityLabel={label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`w-full rounded-[10px] border bg-card px-3 font-sans text-14 text-ink ${multiline ? 'min-h-[96px] py-[10px]' : ''} ${edge} ${className}`}
        style={{ writingDirection: 'auto', height: multiline ? undefined : (height ?? FIELD_HEIGHT) }}
        {...rest}
      />
      <AnimatedView
        pointerEvents="none"
        className="absolute start-[9px] flex-row items-center bg-card px-1"
        style={{ top }}
      >
        <Txt
          size={floated ? 11 : 13}
          weight={floated ? 'medium' : 'normal'}
          tone={error ? 'danger' : focused ? 'sideA' : floated ? 'ink2' : 'ink3'}
          numberOfLines={1}
        >
          {label}
        </Txt>
      </AnimatedView>
      {error ? (
        <Txt size={12} tone="danger" className="mt-1.5">
          {error}
        </Txt>
      ) : null}
      {hint ? (
        <Txt size={11} tone="ink3" className="mt-1.5 leading-4">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
});
