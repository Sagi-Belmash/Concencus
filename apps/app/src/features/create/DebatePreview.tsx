import type { Category, DebateSummary } from '@consensus/shared';
import { View } from 'react-native';
import { tagChips } from '../../components/TagChip';
import { hashtag } from '../../lib/hashtag';
import { timeLeft } from '../../lib/format';
import { Avatar } from '../../ui/Avatar';
import { HoldTile } from '../../ui/HoldTile';
import { Meta } from '../../ui/Meta';
import { Txt } from '../../ui/Txt';

type Props = { debate: DebateSummary; category: Category | null };

/** "How it will look in the feed": the row this debate will be, drawn from what has been typed so far. */
export function DebatePreview({ debate, category }: Props) {
  return (
    <View className="flex-row items-stretch gap-[22px] rounded-[16px] border border-line bg-card px-6 py-5" accessible={false}>
      <View className="w-[43%] shrink-0 flex-col justify-between gap-3 py-0.5">
        <View className="gap-[7px]">
          <Meta tone="ink3" items={[category ? hashtag(category.name) : 'No discussion yet', ...tagChips(debate.tags), 'now']} />
          <Txt size={19} weight="semibold" tone="ink" auto className="leading-[25px] tracking-[-0.018em]">
            {debate.title}
          </Txt>
        </View>
        <View className="flex-row flex-wrap items-center gap-[7px]">
          <Avatar url={debate.author.avatarUrl} name={debate.author.displayName} size={22} />
          <Txt size={11} tone="ink2" numberOfLines={1} auto>
            {debate.author.displayName}
          </Txt>
          <Txt size={11} tone="ink3" numberOfLines={1}>
            · {debate.mindsChanged} minds changed{timeLeft(debate.endsAt) ? ` · ${timeLeft(debate.endsAt)}` : ''}
          </Txt>
        </View>
      </View>
      <View className="min-w-0 flex-1 flex-row gap-[10px] py-5">
        <HoldTile side="A" label={debate.sideALabel} pct={null} state="open" size="row" closed className="flex-1" />
        <HoldTile side="B" label={debate.sideBLabel} pct={null} state="open" size="row" closed className="flex-1" />
      </View>
    </View>
  );
}
