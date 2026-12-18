import type { DebateDetail, Side } from '@consensus/shared';
import { otherSide } from '@consensus/shared';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { newIdempotencyKey } from '../../api/client';
import { errorText } from '../../api/errors';
import { useAuthState, useRequireAuth } from '../../auth';
import { useVote } from '../../hooks/useVote';
import { HoldToVoteButton } from './HoldToVoteButton';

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
  const { signedIn } = useAuthState();
  const [tooShort, setTooShort] = useState(false);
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
            `Read the other side ("${labelOf(debate, other)}"). If an argument convinces you, tap "This changed my mind".`}
        </Text>
      </View>
    );
  }

  const cast = (side: Side) => {
    const attempt = keyRef.current?.side === side ? keyRef.current : { side, key: newIdempotencyKey() };
    keyRef.current = attempt;
    setTooShort(false);
    vote.reset();
    vote.mutate(
      { side, idempotencyKey: attempt.key },
      { onSuccess: () => (keyRef.current = null) },
    );
  };
  const pendingSide = vote.isPending ? (vote.variables?.side ?? null) : null;

  return (
    <View className="gap-3 rounded-2xl border border-border bg-bg p-4">
      <Text className="text-base font-semibold text-fg">Where do you stand?</Text>
      <View className="flex-row gap-3">
        {(['A', 'B'] as const).map((side) => (
          <HoldToVoteButton
            key={side}
            side={side}
            label={labelOf(debate, side)}
            pending={pendingSide === side}
            disabled={vote.isPending && pendingSide !== side}
            onConfirm={() => requireAuth(() => cast(side))}
            onTooShort={() => setTooShort(true)}
            className="flex-1"
          />
        ))}
      </View>
      <Text className={`text-sm ${tooShort ? 'text-danger' : 'text-muted'}`}>
        {!signedIn
          ? 'Sign in to vote. Hold your side for 1 second, then release.'
          : tooShort
            ? 'Too quick. Hold your side for a full second, then release.'
            : 'Hold your side for 1 second, then release. You can only switch later if an argument changes your mind.'}
      </Text>
      {vote.isError && <Text className="text-sm text-danger">{errorText(vote.error)}</Text>}
    </View>
  );
}
