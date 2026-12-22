import type { DebateDetail } from '@consensus/shared';
import { View } from 'react-native';
import { Avatar } from '../../ui/Avatar';
import { SideTag } from '../../ui/Tags';
import { Txt } from '../../ui/Txt';

/** Closed only: the argument that moved the most people, as a quote under the result. */
export function MostPersuasive({ debate }: { debate: DebateDetail }) {
  const top = debate.result?.mostPersuasive;
  if (!top) return null;
  return (
    <View className="mt-[22px] border-t border-line pt-5">
      <Txt size={12} weight="medium" tone="ink2" className="mb-3">
        Most persuasive argument
      </Txt>
      <Txt size={15} tone="ink" auto className="leading-6">
        {`“${top.body}”`}
      </Txt>
      <View className="mt-3 flex-row flex-wrap items-center gap-2">
        <Avatar url={top.author.avatarUrl} name={top.author.displayName} size={22} />
        <Txt size={11} tone="ink3" auto>
          {top.author.displayName}
        </Txt>
        <SideTag side={top.authorSide} label={top.authorSide === 'A' ? debate.sideALabel : debate.sideBLabel} />
        {top.persuadedCount > 0 ? (
          <>
            <Txt size={11} tone="ink3">·</Txt>
            <Txt size={11} weight="semibold" tone="ink" className="tabular-nums">
              {top.persuadedCount}
            </Txt>
            <Txt size={11} tone="ink3" numberOfLines={1}>
              minds changed
            </Txt>
          </>
        ) : null}
      </View>
    </View>
  );
}
