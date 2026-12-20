import type { UserStats } from '@consensus/shared';
import { View } from 'react-native';
import { compactNumber } from '../../lib/format';
import { Txt } from '../../ui/Txt';

const ITEMS: { key: keyof UserStats; label: string }[] = [
  { key: 'debatesStarted', label: 'Debates started' },
  { key: 'argumentsPosted', label: 'Arguments' },
  { key: 'mindsChanged', label: 'Minds changed' },
  { key: 'persuadedCount', label: 'People persuaded' },
];

/** The four numbers a profile is summed up by. */
export function StatsRow({ stats }: { stats: UserStats }) {
  return (
    <View className="mt-6 flex-row flex-wrap gap-10 border-t border-line pt-5">
      {ITEMS.map(({ key, label }) => (
        <View key={key}>
          <Txt size={24} weight="semibold" tone="ink" className="tabular-nums tracking-[-0.02em]">
            {compactNumber(stats[key])}
          </Txt>
          <Txt size={11} tone="ink3" className="mt-0.5">
            {label}
          </Txt>
        </View>
      ))}
    </View>
  );
}
