import type { Side } from '@consensus/shared';
import { Text, View } from 'react-native';
import { ActionButton } from './ActionButton';
import { SheetModal } from './SheetModal';

type Props = {
  side: Side | null;
  label: string;
  pending: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
};

export function VoteConfirmSheet({ side, label, pending, error, onConfirm, onClose }: Props) {
  return (
    <SheetModal visible={side !== null} onClose={onClose}>
      <Text className="text-xl font-bold text-fg" style={{ writingDirection: 'auto' }}>
        Vote for {label}?
      </Text>
      <Text className="text-base text-muted">You can only switch later if an argument changes your mind.</Text>
      {error && <Text className="text-sm text-danger">{error}</Text>}
      <View className="flex-row gap-3">
        <ActionButton label="Cancel" variant="ghost" onPress={onClose} className="flex-1" />
        <ActionButton
          label="Vote"
          variant={side === 'B' ? 'sideB' : 'sideA'}
          onPress={onConfirm}
          loading={pending}
          className="flex-1"
        />
      </View>
    </SheetModal>
  );
}
