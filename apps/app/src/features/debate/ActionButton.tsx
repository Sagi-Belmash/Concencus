import { ActivityIndicator, Pressable, Text } from 'react-native';

type Variant = 'primary' | 'sideA' | 'sideB' | 'ghost';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
};

const BOX: Record<Variant, string> = {
  primary: 'bg-primary',
  sideA: 'bg-sideA',
  sideB: 'bg-sideB',
  ghost: 'border border-border bg-bg',
};

/** Interim button until packages/ui ships Button. */
export function ActionButton({ label, onPress, variant = 'primary', disabled, loading, className }: Props) {
  const text = variant === 'ghost' ? 'text-fg' : 'text-onPrimary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      className={`min-h-11 flex-row items-center justify-center rounded-xl px-4 py-2.5 ${BOX[variant]} ${
        disabled ? 'opacity-50' : ''
      } ${className ?? ''}`}
    >
      {loading ? (
        <ActivityIndicator className={text} />
      ) : (
        <Text className={`text-center font-semibold ${text}`} style={{ writingDirection: 'auto' }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
