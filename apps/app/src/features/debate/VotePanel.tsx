import type { DebateDetail, Side } from '@consensus/shared';
import { otherSide } from '@consensus/shared';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { newIdempotencyKey } from '../../api/client';
import { errorText } from '../../api/errors';
import { useRequireAuth } from '../../auth';
import { useVote } from '../../hooks/useVote';
import { ActionButton } from './ActionButton';
import { VoteConfirmSheet } from './VoteConfirmSheet';

type Props = { debate: DebateDetail };

const labelOf = (d: DebateDetail, side: Side) => (side === 'A' ? d.sideALabel : d.sideBLabel);

function cooldownText(nextAt: string | null): string | null {
  if (!nextAt) return null;
  const ms = new Date(nextAt).getTime() - Date.now();
  if (ms <= 0) return null;
  const h = Math.ceil(ms / 3_600_000);
  return `You can change your mind again in ${h}h.`;
}

export function VotePanel({ debate }: Props) {
  const vote = useVote(debate.id);
  const requireAuth = useRequireAuth();
  const [picked, setPicked] = useState<Side | null>(null);
  const keyRef = useRef<{ side: Side; key: string } | null>(null);

  if (debate.myStance) {
    const other = otherSide(debate.myStance);
    const cooldown = cooldownText(debate.nextMindChangeAt);
    return (
      <View className={`gap-1 rounded-2xl p-4 ${debate.myStance === 'A' ? 'bg-sideAMuted' : 'bg-sideBMuted'}`}>
        <Text className="text-base font-semibold text-fg" style={{ writingDirection: 'auto' }}>
          You voted {labelOf(debate, debate.myStance)}
        </Text>
        <Text className="text-sm text-muted" style={{ writingDirection: 'auto' }}>
          {cooldown ??
            `Read the ${labelOf(debate, other)} side. If an argument convinces you, tap "This changed my mind".`}
        </Text>
      </View>
    );
  }

  const open = (side: Side) => {
    if (keyRef.current?.side !== side) keyRef.current = { side, key: newIdempotencyKey() };
    vote.reset();
    setPicked(side);
  };
  const confirm = () => {
    if (!picked || !keyRef.current) return;
    vote.mutate(
      { side: picked, idempotencyKey: keyRef.current.key },
      {
        onSuccess: () => {
          keyRef.current = null;
          setPicked(null);
        },
      },
    );
  };

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <Text className="text-base font-semibold text-fg">Where do you stand?</Text>
      <View className="flex-row gap-3">
        <ActionButton label={debate.sideALabel} variant="sideA" onPress={() => requireAuth(() => open('A'))} className="flex-1" />
        <ActionButton label={debate.sideBLabel} variant="sideB" onPress={() => requireAuth(() => open('B'))} className="flex-1" />
      </View>
      <VoteConfirmSheet
        side={picked}
        label={picked ? labelOf(debate, picked) : ''}
        pending={vote.isPending}
        error={vote.isError ? errorText(vote.error) : null}
        onConfirm={confirm}
        onClose={() => setPicked(null)}
      />
    </View>
  );
}
