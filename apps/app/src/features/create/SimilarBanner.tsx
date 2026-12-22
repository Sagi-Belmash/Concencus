import type { SimilarDebate } from '@consensus/shared';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Button } from '../../ui/Button';
import { Txt } from '../../ui/Txt';

/** The question is already being asked: join that debate rather than start it over. */
export function SimilarBanner({ items }: { items: SimilarDebate[] }) {
  const router = useRouter();
  const first = items[0];
  if (!first) return null;
  return (
    <View className="rounded-[12px] bg-raised p-[14px]">
      <Txt size={13} weight="medium" tone="ink">
        A debate like this is already open
      </Txt>
      {/* One row that never wraps: the match clips, the way out stays beside it. Only the button navigates. */}
      <View className="mt-[10px] flex-row items-center gap-[10px]">
        <Txt size={13} tone="ink2" auto numberOfLines={1} className="min-w-0 flex-1 leading-5">
          {first.title} · {(first.counts.votesA + first.counts.votesB).toLocaleString()} votes
        </Txt>
        <Button label="Join that one" variant="outline" size="sm" onPress={() => router.push(`/d/${first.id}`)} />
      </View>
    </View>
  );
}
