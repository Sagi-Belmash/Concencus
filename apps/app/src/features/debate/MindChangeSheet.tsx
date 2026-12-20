import type { Argument, DebateDetail } from '@consensus/shared';
import { LIMITS } from '@consensus/shared';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { newIdempotencyKey } from '../../api/client';
import { errorText } from '../../api/errors';
import { useMindChange } from '../../hooks/useMindChange';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { TextArea } from '../../ui/TextArea';
import { toast } from '../../ui/Toast';
import { Txt } from '../../ui/Txt';

type Props = { debate: DebateDetail; post: Argument; onClose: () => void };

const HOUR_MS = 3_600_000;
/** The quote is a reminder, not the argument: the card above has all of it. */
const QUOTE_MAX = 190;

/** "Move to X?": the one way a vote changes. Credits the argument that did it. */
export function MindChangeSheet({ debate, post, onClose }: Props) {
  const mindChange = useMindChange(debate.id);
  const [note, setNote] = useState('');
  const keyRef = useRef(newIdempotencyKey());
  const to = post.authorSide;
  const label = to === 'A' ? debate.sideALabel : debate.sideBLabel;
  // Captured at open: the optimistic update sets a new cooldown while the request is in flight.
  const [cooldownMs] = useState(() => (debate.nextMindChangeAt ? new Date(debate.nextMindChangeAt).getTime() - Date.now() : 0));
  const onCooldown = cooldownMs > 0;
  const quote = post.body.length > QUOTE_MAX ? `${post.body.slice(0, QUOTE_MAX - 1).trimEnd()}…` : post.body;

  const confirm = () =>
    mindChange.mutate(
      { post, note, idempotencyKey: keyRef.current },
      {
        onSuccess: () => {
          toast(`You credited ${post.author.displayName} and moved to ${label}.`, to === 'A' ? 'sideA' : 'sideB');
          onClose();
        },
      },
    );

  return (
    <Sheet open onClose={onClose} title={`Move to ${label}?`}>
      <View className="mt-3 rounded-[12px] bg-raised p-[14px]">
        <Txt size={13} tone="ink" auto>
          {quote}
        </Txt>
        <Txt size={11} tone="ink3" auto className="mt-2">
          {post.author.displayName}
        </Txt>
      </View>
      <Txt size={13} tone="ink2" auto className="mt-3 leading-5">
        {post.author.displayName} gets the credit, the counter on this debate goes up by one, and you cannot change your
        mind again here for 24 hours.
      </Txt>
      <TextArea
        className="mt-3"
        accessibilityLabel="Why it changed your mind (optional)"
        placeholder="Why did it change your mind? (optional, private)"
        value={note}
        onChangeText={setNote}
        maxLength={LIMITS.note}
        minHeight={64}
      />
      {onCooldown ? (
        <Txt size={12} tone="danger" className="mt-2">
          You can change your mind once a day per debate. Try again in {Math.ceil(cooldownMs / HOUR_MS)}h.
        </Txt>
      ) : null}
      {mindChange.isError ? (
        <Txt size={12} tone="danger" className="mt-2">
          {errorText(mindChange.error)}
        </Txt>
      ) : null}
      <View className="mt-5 flex-row flex-wrap justify-end gap-2">
        <Button label="Cancel" variant="ghost" onPress={onClose} />
        <Button label="Credit and move" variant="solid" size="lg" onPress={confirm} disabled={onCooldown} busy={mindChange.isPending} />
      </View>
    </Sheet>
  );
}
