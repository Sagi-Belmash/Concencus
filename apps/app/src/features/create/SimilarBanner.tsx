import type { SimilarDebate } from '@consensus/shared';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Button } from '../../ui/Button';
import { Txt } from '../../ui/Txt';

const SHOWN = 3;

/** The question is already being asked: join that debate rather than start it over. */
export function SimilarBanner({ items }: { items: SimilarDebate[] }) {
  const router = useRouter();
  const shown = items.slice(0, SHOWN);
  if (shown.length === 0) return null;
  return (
    <View className="gap-2 rounded-[12px] bg-raised p-[14px]">
      <Txt size={13} weight="semibold" tone="ink">
        A debate like this is already open
      </Txt>
      {shown.map((d) => (
        <Txt
          key={d.id}
          size={13}
          tone="ink2"
          auto
          numberOfLines={1}
          onPress={() => router.push(`/d/${d.id}`)}
          accessibilityRole="link"
          className="leading-5"
        >
          {d.title} · {(d.counts.votesA + d.counts.votesB).toLocaleString()} votes
        </Txt>
      ))}
      <Button label="Join that one" variant="outline" size="sm" onPress={() => router.push(`/d/${shown[0].id}`)} />
    </View>
  );
}
