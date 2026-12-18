import type { Argument, DebateDetail } from '@consensus/shared';
import { LIMITS } from '@consensus/shared';
import { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { newIdempotencyKey } from '../../api/client';
import { errorText } from '../../api/errors';
import { useMindChange } from '../../hooks/useMindChange';
import { ActionButton } from './ActionButton';
import { useMindChangeToast } from './mindChangeToastStore';
import { SheetModal } from './SheetModal';

type Props = { debate: DebateDetail; post: Argument; onClose: () => void };

export function MindChangeSheet({ debate, post, onClose }: Props) {
  const mindChange = useMindChange(debate.id);
  const showToast = useMindChangeToast((s) => s.show);
  const [note, setNote] = useState('');
  const keyRef = useRef(newIdempotencyKey());
  const to = post.authorSide;
  const label = to === 'A' ? debate.sideALabel : debate.sideBLabel;
  // Captured at open: the optimistic update sets a new cooldown while the request is in flight.
  const [cooldownMs] = useState(() =>
    debate.nextMindChangeAt ? new Date(debate.nextMindChangeAt).getTime() - Date.now() : 0,
  );
  const onCooldown = cooldownMs > 0;

  const confirm = () =>
    mindChange.mutate(
      { post, note, idempotencyKey: keyRef.current },
      {
        onSuccess: () => {
          showToast(debate.id, to, `You switched to ${label}. ${post.author.displayName} gets the credit.`);
          onClose();
        },
      },
    );

  return (
    <SheetModal visible onClose={onClose}>
      <Text className="text-xl font-bold text-fg" style={{ writingDirection: 'auto' }}>
        Switch to {label}?
      </Text>
      <Text className="text-base text-muted" style={{ writingDirection: 'auto' }}>
        {"You're crediting this argument by "}
        {post.author.displayName}:
      </Text>
      <View className={`border-s-4 ps-3 ${to === 'A' ? 'border-sideA' : 'border-sideB'}`}>
        <Text className="text-sm text-fg" numberOfLines={3} style={{ writingDirection: 'auto' }}>
          {post.body}
        </Text>
      </View>
      <TextInput
        value={note}
        onChangeText={setNote}
        maxLength={LIMITS.note}
        multiline
        placeholder="What changed your mind? (optional)"
        className="min-h-20 rounded-xl border border-border bg-surface p-3 text-fg"
        style={{ writingDirection: 'auto', textAlignVertical: 'top' }}
      />
      <Text className="-mt-2 text-xs text-muted">Private: only you can see your note.</Text>
      {onCooldown && (
        <Text className="text-sm text-danger">
          You can change your mind once a day per debate. Try again in {Math.ceil(cooldownMs / 3_600_000)}h.
        </Text>
      )}
      {mindChange.isError && <Text className="text-sm text-danger">{errorText(mindChange.error)}</Text>}
      <View className="flex-row gap-3">
        <ActionButton label="Cancel" variant="ghost" onPress={onClose} className="flex-1" />
        <ActionButton
          label="Change my mind"
          variant={to === 'A' ? 'sideA' : 'sideB'}
          onPress={confirm}
          loading={mindChange.isPending}
          disabled={onCooldown}
          className="flex-1"
        />
      </View>
    </SheetModal>
  );
}
