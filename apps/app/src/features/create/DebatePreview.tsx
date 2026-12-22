import type { Category, DebateSummary } from '@consensus/shared';
import { View } from 'react-native';
import { tagChips } from '../../components/TagChip';
import { hashtag } from '../../lib/hashtag';
import { Avatar } from '../../ui/Avatar';
import { HoldTile } from '../../ui/HoldTile';
import { Meta } from '../../ui/Meta';
import { Txt } from '../../ui/Txt';
import { useBreakpoints } from '../../ui/useBreakpoints';

type Props = { debate: DebateSummary; category: Category | null; endsLabel?: string | null };

/** "How it will look in the feed": the row this debate will be, drawn from what has been typed so far. */
export function DebatePreview({ debate, category, endsLabel = null }: Props) {
  // A feed row stacks under 700px, as in the feed itself.
  const { compact } = useBreakpoints();
  return (
    <View
      className={`min-h-[150px] items-stretch rounded-[16px] border border-line bg-card px-6 py-5 ${
        compact ? 'flex-col gap-[14px]' : 'flex-row gap-[22px]'
      }`}
      accessible={false}
    >
      <View
        className={`flex-col justify-between gap-3 py-0.5 ${
          compact ? 'min-w-0 flex-1' : 'w-[33%] min-w-0 shrink-0'
        }`}
      >
        <View className="gap-[7px]">
          <Meta
            tone="ink3"
            items={[
              category ? hashtag(category.name) : 'No discussion yet',
              ...tagChips(debate.tags),
              // The length itself rides in the meta line; "now" only when there is none.
              endsLabel ?? 'now',
            ]}
          />
          <Txt size={23} weight="semibold" tone="ink" auto className="tracking-[-0.018em]">
            {debate.title}
          </Txt>
        </View>
        <View className="flex-row flex-wrap items-center gap-[7px]">
          <Avatar url={debate.author.avatarUrl} name={debate.author.displayName} size={22} />
          <Txt size={11} tone="ink2" numberOfLines={1} auto>
            {debate.author.displayName}
          </Txt>
          <Txt size={11} tone="ink3">
            ·
          </Txt>
          <Txt size={11} tone="ink3" auto>
            <Txt size={11} weight="semibold" tone="ink">
              {debate.mindsChanged}
            </Txt>{' '}
            minds changed
          </Txt>
          {endsLabel ? (
            <>
              <Txt size={11} tone="ink3">
                ·
              </Txt>
              <Txt size={11} tone="ink3">
                {endsLabel}
              </Txt>
            </>
          ) : null}
        </View>
      </View>
      <View className={`min-w-0 flex-1 flex-row gap-[10px] ${compact ? 'min-h-[128px]' : 'py-5'}`}>
        <HoldTile side="A" label={debate.sideALabel} pct={null} state="open" size="row" closed className="flex-1" />
        <HoldTile side="B" label={debate.sideBLabel} pct={null} state="open" size="row" closed className="flex-1" />
      </View>
    </View>
  );
}
