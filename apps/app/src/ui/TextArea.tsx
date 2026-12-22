import { Platform, TextInput, View, type TextInputProps } from 'react-native';
import { useUnstableNativeVariable } from 'nativewind';
import { useState } from 'react';

export interface TextAreaProps extends Omit<TextInputProps, 'style' | 'placeholder' | 'multiline'> {
  placeholder?: string;
  /** Read out by screen readers. */
  accessibilityLabel: string;
  minHeight?: number;
  /**
   * Draws a thin box of its own, and shows focus with its edge. For a place
   * where nothing nearer than the card is around it, as in a sheet.
   */
  boxed?: boolean;
}

/** Several lines of a person's own writing. The card around it is the box, unless it draws one with `boxed`. */
export function TextArea({ placeholder, accessibilityLabel, minHeight = 44, boxed = false, onFocus, onBlur, className = '', ...rest }: TextAreaProps) {
  const [focused, setFocused] = useState(false);
  // The placeholder colour is a plain prop, not a style, so it cannot hold a
  // variable on native: read the token's value instead.
  const nativeText3 = useUnstableNativeVariable('--text3');
  const placeholderColor = Platform.OS === 'web' ? 'var(--text3)' : nativeText3;

  const field = (
    <TextInput
      multiline
      placeholder={placeholder}
      placeholderTextColor={placeholderColor}
      accessibilityLabel={accessibilityLabel}
      textAlignVertical="top"
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      className={`w-full p-0 font-sans text-14 leading-[22px] text-ink ${boxed ? '' : className}`}
      style={{ writingDirection: 'auto', minHeight }}
      {...rest}
    />
  );
  if (!boxed) return field;
  return <View className={`rounded-[10px] border px-3 py-[10px] ${focused ? 'border-sideA' : 'border-line'} ${className}`}>{field}</View>;
}
