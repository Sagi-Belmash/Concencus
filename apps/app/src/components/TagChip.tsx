import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import { Txt } from '../ui/Txt';

type Props = {
  tag: string;
  onPress?: () => void;
  onRemove?: () => void;
  size?: 'sm' | 'md';
};

/** A user hashtag as `#tag`. Tappable (filters the feed) or removable (in an input, or as the active filter). */
export function TagChip({ tag, onPress, onRemove, size = 'sm' }: Props) {
  const label = `#${tag}`;
  const action = onRemove ?? onPress;
  return (
    <Pressable
      onPress={action}
      disabled={!action}
      hitSlop={4}
      accessibilityRole={action ? 'button' : 'text'}
      accessibilityLabel={onRemove ? `Remove ${label}` : onPress ? `Show debates tagged ${label}` : label}
      // Nothing on the page is shorter than 24px to the finger; a chip's text alone would be 16.
      className={`flex-row items-center gap-1 rounded-[7px] border border-line bg-raised ${
        size === 'sm' ? 'min-h-[24px] px-2' : 'h-[28px] px-[10px]'
      } ${action ? 'active:bg-avatar' : ''}`}
    >
      <Txt size={size === 'sm' ? 11 : 13} weight="medium" tone="ink2" auto>
        {label}
      </Txt>
      {onRemove ? (
        <Txt size={size === 'sm' ? 11 : 13} weight="bold" tone="ink3">
          ×
        </Txt>
      ) : null}
    </Pressable>
  );
}

/** A debate's hashtags as items for a Meta line: at most `max` of them, then "+n" for the rest. */
export function tagChips(tags: string[], onPress?: (tag: string) => void, max = 3): ReactNode[] {
  const shown = tags.slice(0, max);
  const rest = tags.length - shown.length;
  return [
    ...shown.map((tag) => <TagChip key={tag} tag={tag} onPress={onPress ? () => onPress(tag) : undefined} />),
    ...(rest > 0 ? [<Txt key="more" size={11} tone="ink3">{`+${rest}`}</Txt>] : []),
  ];
}
