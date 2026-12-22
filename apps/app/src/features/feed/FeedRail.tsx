import type { DebateSummary } from '@consensus/shared';
import { Pressable, View } from 'react-native';
import { useFeed } from '../../hooks/useFeed';
import { timeLeft } from '../../lib/format';
import { Icon } from '../../ui/Icon';
import { Txt } from '../../ui/Txt';
import { RailCard } from './RailCard';
import { RailItem } from './RailItem';
import { RailPersuasive } from './RailPersuasive';

const DAY_MS = 86_400_000;
const SHOWN = 3;

/**
 * The boxes beside the featured debate, each answering a question the feed
 * itself raises: what is moving, what is about to end, what moved the most
 * people. They read the first page of the main feed.
 */
export function FeedRail({ onOpen }: { onOpen: (debate: DebateSummary) => void }) {
  const feed = useFeed('trending', null, null);
  const debates = feed.data?.pages[0]?.items ?? [];
  const now = Date.now();

  const fastest = debates.filter((d) => d.mindsChanged > 0).sort((x, y) => y.mindsChanged - x.mindsChanged).slice(0, SHOWN);
  // Still open, and due to end within the day.
  const closing = debates
    .flatMap((d) => {
      const left = d.endsAt === null ? null : new Date(d.endsAt).getTime() - now;
      return d.status === 'open' && left !== null && left > 0 && left < DAY_MS ? [{ debate: d, left }] : [];
    })
    .sort((x, y) => x.left - y.left)
    .slice(0, SHOWN)
    .map((entry) => entry.debate);
  // The debate to quote an argument from: the one whose room has moved the most.
  const persuasive = fastest[0] ?? null;

  if (fastest.length + closing.length === 0) return null;

  return (
    <View className="min-w-0 flex-[1_1_320px] flex-row flex-wrap gap-4">
      {fastest.length > 0 ? (
        <RailCard title="Minds changing fastest">
          {fastest.map((d) => (
            <RailItem key={d.id} debate={d} onOpen={onOpen}>
              <View className="mt-1.5 flex-row items-center gap-1.5">
                <Icon name="swap" size={13} className="text-solid" />
                <Txt size={11} weight="semibold" tone="ink">
                  +{d.mindsChanged.toLocaleString()}
                </Txt>
                <Txt size={11} tone="ink3">
                  minds changed
                </Txt>
              </View>
            </RailItem>
          ))}
        </RailCard>
      ) : null}
      {closing.length > 0 ? (
        <RailCard title="Closing today">
          {closing.map((d) => (
            <Pressable key={d.id} accessibilityRole="link" onPress={() => onOpen(d)} className="flex-row items-baseline gap-[10px]">
              <Txt size={13} tone="ink" numberOfLines={2} className="flex-1 leading-[18px]" auto>
                {d.title}
              </Txt>
              <Txt size={11} tone="ink3" className="shrink-0">
                {timeLeft(d.endsAt)}
              </Txt>
            </Pressable>
          ))}
        </RailCard>
      ) : null}
      {persuasive ? <RailPersuasive debate={persuasive} onOpen={onOpen} /> : null}
    </View>
  );
}
