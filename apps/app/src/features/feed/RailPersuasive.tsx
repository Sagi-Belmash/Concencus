import type { DebateSummary } from '@consensus/shared';
import { Pressable, View } from 'react-native';
import { useArguments } from '../../hooks/useArguments';
import { Avatar } from '../../ui/Avatar';
import { Txt } from '../../ui/Txt';
import { RailCard } from './RailCard';

/**
 * "Most persuasive today": the argument that moved the most people, on the
 * debate that moved the most people. The debate comes from the feed's first
 * page; the argument from its top-voted column.
 */
export function RailPersuasive({ debate, onOpen }: { debate: DebateSummary; onOpen: (debate: DebateSummary) => void }) {
  const a = useArguments(debate.id, 'A', 'top');
  const b = useArguments(debate.id, 'B', 'top');

  if (a.isPending || b.isPending) return null;
  const best = [...(a.data?.pages[0]?.items ?? []), ...(b.data?.pages[0]?.items ?? [])].sort(
    (x, y) => y.persuadedCount - x.persuadedCount,
  )[0];
  if (!best) return null;

  return (
    <RailCard title="Most persuasive today" grow>
      <Pressable accessibilityRole="link" onPress={() => onOpen(debate)} className="flex-col">
        <Txt size={13} tone="ink" numberOfLines={5} className="leading-[20px]" auto>
          {`“${best.body}”`}
        </Txt>
        <View className="mt-[10px] flex-row flex-wrap items-center gap-1.5">
          <Avatar url={best.author.avatarUrl} name={best.author.displayName} size={20} />
          <Txt size={11} tone="ink3" numberOfLines={1} auto>
            {best.author.displayName}
          </Txt>
          <Txt size={11} tone="ink3">·</Txt>
          <Txt size={11} weight="semibold" tone="ink" className="tabular-nums">
            {best.persuadedCount.toLocaleString()}
          </Txt>
          <Txt size={11} tone="ink3">{best.persuadedCount === 1 ? 'mind changed' : 'minds changed'}</Txt>
        </View>
        <Txt size={11} tone="ink3" className="mt-2" numberOfLines={1} auto>
          {debate.title}
        </Txt>
      </Pressable>
    </RailCard>
  );
}
