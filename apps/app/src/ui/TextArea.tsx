import { Platform, TextInput, type TextInputProps } from 'react-native';
import { useUnstableNativeVariable } from 'nativewind';

export interface TextAreaProps extends Omit<TextInputProps, 'style' | 'placeholder' | 'multiline'> {
  placeholder?: string;
  /** Read out by screen readers. */
  accessibilityLabel: string;
  minHeight?: number;
}

/** Several lines of a person's own writing, with no box of its own: the card around it is the box. */
export function TextArea({ placeholder, accessibilityLabel, minHeight = 44, ...rest }: TextAreaProps) {
  // The placeholder colour is a plain prop, not a style, so it cannot hold a
  // variable on native: read the token's value instead.
  const nativeText3 = useUnstableNativeVariable('--text3');
  const placeholderColor = Platform.OS === 'web' ? 'var(--text3)' : nativeText3;
  return (
    <TextInput
      multiline
      placeholder={placeholder}
      placeholderTextColor={placeholderColor}
      accessibilityLabel={accessibilityLabel}
      textAlignVertical="top"
      className="w-full p-0 font-sans text-14 leading-[22px] text-ink"
      style={{ writingDirection: 'auto', minHeight }}
      {...rest}
    />
  );
}
