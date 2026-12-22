import { BADGES, type Badge } from '@consensus/shared';
import { View } from 'react-native';
import { Icon } from '../../ui/Icon';
import { Txt } from '../../ui/Txt';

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

/** The three badges, earned or not: earned ones are filled, the rest wait outlined. */
export function BadgeChips({ badges }: { badges: Badge[] }) {
  return (
    <View className="mt-5 flex-row flex-wrap gap-2">
      {BADGES.map((badge) => {
        const earned = badges.includes(badge);
        return (
          <View
            key={badge}
            accessible
            accessibilityLabel={`${BADGE_LABEL[badge]}: ${earned ? 'earned' : 'not earned yet'}. ${BADGE_HINT[badge]}`}
            className={`h-[30px] flex-row items-center gap-[9px] rounded-[9px] px-[11px] ${earned ? 'bg-raised' : 'border border-line bg-transparent'}`}
          >
            {/* Unearned keeps the same tick, only greyed: what is missing is the colour, not the shape. */}
            <Icon name="check" size={14} className={earned ? 'text-ok' : 'text-ink3'} />
            <Txt size={12} tone={earned ? 'ink' : 'ink3'}>
              {BADGE_LABEL[badge]}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}
