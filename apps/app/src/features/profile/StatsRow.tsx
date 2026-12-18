import type { UserStats } from '@consensus/shared';
import { Text, View } from 'react-native';
import { compactNumber } from '../../lib/format';

const ITEMS: { key: keyof UserStats; label: string }[] = [
  { key: 'mindsChanged', label: 'Minds changed' },
  { key: 'persuadedCount', label: 'Persuaded' },
  { key: 'debatesStarted', label: 'Debates' },
  { key: 'argumentsPosted', label: 'Arguments' },
];

export function StatsRow({ stats }: { stats: UserStats }) {
  return (
    <View className="flex-row rounded-2xl border border-border bg-surface py-3">
      {ITEMS.map(({ key, label }) => (
        <View key={key} className="flex-1 items-center">
          <Text className="text-xl font-bold text-fg">{compactNumber(stats[key])}</Text>
          <Text className="mt-0.5 text-center text-xs text-muted">{label}</Text>
        </View>
      ))}
    </View>
  );
}
