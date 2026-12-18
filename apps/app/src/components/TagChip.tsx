import { Pressable, Text } from 'react-native';

type Props = {
  tag: string;
  onPress?: () => void;
  onRemove?: () => void;
  size?: 'sm' | 'md';
};

/** A user hashtag as `#tag`. Tappable (filter) or removable (input / active filter). */
export function TagChip({ tag, onPress, onRemove, size = 'sm' }: Props) {
  const label = `#${tag}`;
  const text = size === 'sm' ? 'text-xs' : 'text-sm';
  const action = onRemove ?? onPress;
  return (
    <Pressable
      onPress={action}
      disabled={!action}
      hitSlop={4}
      accessibilityRole={action ? 'button' : 'text'}
      accessibilityLabel={onRemove ? `Remove ${label}` : onPress ? `Show debates tagged ${label}` : label}
      className={`flex-row items-center gap-1 rounded-full border border-border bg-bg ${size === 'sm' ? 'px-2 py-0.5' : 'px-3 py-1'} ${action ? 'active:bg-surface' : ''}`}
    >
      <Text className={`${text} font-medium text-primary`} style={{ writingDirection: 'auto' }}>
        {label}
      </Text>
      {onRemove ? <Text className={`${text} font-bold text-muted`}>×</Text> : null}
    </Pressable>
  );
}
