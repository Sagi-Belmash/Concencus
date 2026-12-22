import type { Argument } from '@consensus/shared';
import { View } from 'react-native';
import { countLabel } from '../../lib/format';
import { Txt } from '../../ui/Txt';
import { HiddenReplies } from './HiddenReplies';
import { OpenReplies } from './OpenReplies';

/**
 * "Community replies": the best of a debate's arguments, on the featured card.
 * Until the reader has answered they are held back, so the card shows the
 * shape of them and asks for a side instead.
 */
export function CommunityReplies({
  debateId,
  argumentCount,
  open,
  sideALabel,
  sideBLabel,
  onOpen,
}: {
  debateId: string;
  argumentCount: number;
  /** True once the reader has a side, which is when the arguments may be read. */
  open: boolean;
  /** The two sides' names, so a reply can say which one its author took. */
  sideALabel: string;
  sideBLabel: string;
  onOpen: (post: Argument) => void;
}) {
  return (
    <>
      <View className="mb-[14px] flex-row items-baseline">
        <Txt size={13} weight="semibold" tone="ink" heading={2}>
          Community replies
        </Txt>
        <View className="flex-1" />
        <Txt size={11} tone="ink2">
          {open ? countLabel(argumentCount, 'argument', 'arguments') : 'Hidden'}
        </Txt>
      </View>
      {open ? (
        <OpenReplies debateId={debateId} sideALabel={sideALabel} sideBLabel={sideBLabel} onOpen={onOpen} />
      ) : (
        <HiddenReplies argumentCount={argumentCount} />
      )}
    </>
  );
}
