import type { Argument, DebateDetail } from '@consensus/shared';
import { LIMITS } from '@consensus/shared';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { newIdempotencyKey } from '../../api/client';
import { errorText } from '../../api/errors';
import { waitLabel } from '../../lib/format';
import { useMindChange } from '../../hooks/useMindChange';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { TextArea } from '../../ui/TextArea';
import { Txt } from '../../ui/Txt';

type Props = { debate: DebateDetail; post: Argument; onClose: () => void };

/** The quote is a reminder, not the argument: the card above has all of it. */
const QUOTE_MAX = 190;
/** A whole day keeps the design's own wording; anything shorter is said in minutes or hours. */
const FULL_DAY_LABEL = '24h';

/** Cut a quote at the last whole word, never mid-word. */
function clip(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  let cut = t.slice(0, max);
  const sp = cut.lastIndexOf(' ');
  if (sp > max * 0.6) cut = cut.slice(0, sp);
  return cut.replace(/[\s,;:.\u2014-]+$/, '') + '…';
}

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
  const quote = clip(post.body, QUOTE_MAX);
  const wait = waitLabel(cooldownMs);

  const confirm = () => mindChange.mutate({ post, note, idempotencyKey: keyRef.current }, { onSuccess: onClose });

  return (
    <Sheet open onClose={onClose} title={`Move to ${label}?`}>
      <View className="mt-3 rounded-[12px] bg-raised p-[14px]">
        <Txt size={13} tone="ink" auto>
          {`“${quote}”`}
        </Txt>
        <Txt size={11} tone="ink3" auto className="mt-2">
          {post.author.displayName}
        </Txt>
      </View>
      <Txt size={13} tone="ink2" auto className="mt-[14px] leading-5">
        {post.author.displayName} gets the credit, the counter on this debate goes up by one, and you cannot change your
        mind again here for 24 hours.
      </Txt>
      <TextArea
        boxed
        className="mt-[14px]"
        accessibilityLabel="Why it changed your mind (optional)"
        placeholder="Say what did it (optional)"
        value={note}
        onChangeText={setNote}
        maxLength={LIMITS.note}
        minHeight={64}
      />
      {onCooldown ? (
        <Txt size={12} tone="danger" className="mt-2">
          {`You can change your mind again in ${wait === FULL_DAY_LABEL ? '24 hours' : wait}.`}
        </Txt>
      ) : null}
      {mindChange.isError ? (
        <Txt size={12} tone="danger" className="mt-2">
          {errorText(mindChange.error)}
        </Txt>
      ) : null}
      <View className="mt-5 flex-row flex-wrap justify-end gap-2">
        <Button label="Cancel" variant="outline" className="border-line" onPress={onClose} />
        <Button label="Credit and move" variant="solid" size="lg" onPress={confirm} disabled={onCooldown} busy={mindChange.isPending} />
      </View>
    </Sheet>
  );
}
