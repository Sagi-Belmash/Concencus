import type { Side } from '@consensus/shared';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { ActionButton } from './ActionButton';
import { HoldToVoteButton } from './HoldToVoteButton';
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
  const [tooShort, setTooShort] = useState(false);
  useEffect(() => setTooShort(false), [side]);

  const confirm = () => {
    setTooShort(false);
    onConfirm();
  };

  return (
    <SheetModal visible={side !== null} onClose={onClose}>
      <Text className="text-xl font-bold text-fg" style={{ writingDirection: 'auto' }}>
        Vote for {label}?
      </Text>
      <Text className="text-base text-muted">You can only switch later if an argument changes your mind.</Text>
      <Text className={`text-sm ${tooShort ? 'text-danger' : 'text-muted'}`}>
        {tooShort ? 'Too quick. Hold for a full second, then release.' : 'Hold the button for 1 second, then release.'}
      </Text>
      {error && <Text className="text-sm text-danger">{error}</Text>}
      <View className="flex-row gap-3">
        <ActionButton label="Cancel" variant="ghost" onPress={onClose} className="flex-1" />
        <HoldToVoteButton
          side={side ?? 'A'}
          pending={pending}
          onConfirm={confirm}
          onTooShort={() => setTooShort(true)}
          className="flex-1"
        />
      </View>
    </SheetModal>
  );
}
