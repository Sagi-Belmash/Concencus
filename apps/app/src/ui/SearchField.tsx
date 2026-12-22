import { useRef, type RefObject } from 'react';
import { Platform, type ReturnKeyTypeOptions, type TextInputInstance } from 'react-native';
import { useUnstableNativeVariable } from 'nativewind';
import { Pressable, TextInput, View } from 'react-native';
import { Icon } from './Icon';

export interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  /** Read out by screen readers. */
  label: string;
  placeholder?: string;
  /** The keyboard's search key, or Enter. */
  onSubmit?: () => void;
  /** Set when the field is the page's own search rather than one line of a form. */
  autoFocus?: boolean;
  inputRef?: RefObject<TextInputInstance | null>;
}

/**
 * The search page's box: taller than a form field, with its lens on show and
 * its example in place from the start, because here looking something up is
 * the whole page. Escape empties it.
 */
export function SearchField({ value, onChangeText, label, placeholder = 'Search debates', onSubmit, autoFocus = false, inputRef }: SearchFieldProps) {
  const own = useRef<TextInputInstance>(null);
  const field = inputRef ?? own;
  const empty = value.length === 0;
  // The placeholder colour is a plain prop, not a style, so it cannot hold a variable on native: read the token's value instead.
  const placeholderColor = Platform.OS === 'web' ? 'var(--text3)' : useUnstableNativeVariable('--text3');

  return (
    <View className="searchbox h-[46px] flex-row items-center gap-[10px] rounded-[12px] border border-border bg-card px-[14px]">
      <Icon name="search" size={17} className="text-ink3" />
      <TextInput
        ref={field}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={placeholderColor}
        accessibilityLabel={label}
        accessibilityRole="searchbox"
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={autoFocus}
        returnKeyType={'search' as ReturnKeyTypeOptions}
        onSubmitEditing={onSubmit}
        className="min-w-0 flex-1 font-sans text-15 text-ink"
        style={{ writingDirection: 'auto' }}
        // The web has no key press event for a field, only the browser's own key down: that is where Escape is heard.
        onKeyDown={(event) => {
          if (event.nativeEvent.key === 'Escape') onChangeText('');
        }}
      />
      {empty ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear the search"
          hitSlop={8}
          onPress={() => {
            onChangeText('');
            field.current?.focus();
          }}
        >
          <Icon name="close" size={14} className="text-ink3" />
        </Pressable>
      )}
    </View>
  );
}
