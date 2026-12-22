import { View } from 'react-native';
import { Button } from './Button';
import { Txt } from './Txt';

/** Nothing to show: a card that says so, and where to go instead. */
export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View className="items-center rounded-[16px] border border-line bg-card px-6 py-10">
      <Txt size={15} weight="semibold" tone="ink" className="text-center">
        {title}
      </Txt>
      {body ? (
        <Txt size={13} tone="ink3" className="mt-[7px] text-center">
          {body}
        </Txt>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="solid" align="center" onPress={onAction} className="mt-4" />
      ) : null}
    </View>
  );
}
