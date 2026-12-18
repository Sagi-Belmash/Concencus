import type { Badge } from '@consensus/shared';
import { Text, View } from 'react-native';

const BADGE_LABEL: Record<Badge, string> = {
  open_mind: 'Open Mind',
  persuader: 'Persuader',
  debate_starter: 'Debate Starter',
};

const BADGE_HINT: Record<Badge, string> = {
  open_mind: 'Changed their mind at least once',
  persuader: 'Changed 5+ minds',
  debate_starter: 'Started a debate with 50+ votes',
};

export function BadgeChips({ badges }: { badges: Badge[] }) {
  if (badges.length === 0) return <Text className="text-sm text-muted">No badges yet.</Text>;
  return (
    <View className="flex-row flex-wrap gap-2">
      {badges.map((b) => (
        <View key={b} className="rounded-full border border-primary px-3 py-1" accessibilityHint={BADGE_HINT[b]}>
          <Text className="text-xs font-semibold text-primary">{BADGE_LABEL[b]}</Text>
        </View>
      ))}
    </View>
  );
}
