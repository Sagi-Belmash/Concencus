import type { ComponentRef, Ref } from 'react';
import { Text, TextInput, View } from 'react-native';

type Props = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  onBlur?: () => void;
  error?: string;
  maxLength?: number;
  placeholder?: string;
  multiline?: boolean;
  hint?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function TextField({ label, value, onChangeText, onBlur, error, maxLength, placeholder, multiline, hint, ref }: Props) {
  return (
    <View className="gap-1.5">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-sm font-semibold text-fg">{label}</Text>
        {maxLength ? (
          <Text className="text-xs text-muted">
            {value.length}/{maxLength}
          </Text>
        ) : null}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        maxLength={maxLength}
        placeholder={placeholder}
        multiline={multiline}
        accessibilityLabel={label}
        className={`rounded-xl border bg-bg px-3 py-2.5 text-base text-fg ${error ? 'border-danger' : 'border-border'} ${multiline ? 'min-h-24' : ''}`}
        style={{ writingDirection: 'auto', textAlignVertical: multiline ? 'top' : 'center' }}
      />
      {error ? <Text className="text-xs text-danger">{error}</Text> : hint ? <Text className="text-xs text-muted">{hint}</Text> : null}
    </View>
  );
}
