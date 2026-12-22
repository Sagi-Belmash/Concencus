import type { DebateSummary } from '@consensus/shared';
import { AnimatedPressable } from '../../ui/animated';
import { useRouter } from 'expo-router';
import { timeAgo } from '../../lib/format';
import { Txt } from '../../ui/Txt';
import { useCardLift } from '../feed/useCardLift';

/**
 * The featured debate, rebuilt in a results list at the size of the rows
 * around it: when it leads, when it was written, and the minds it changed.
 */
export function SearchFeaturedRow({ debate }: { debate: DebateSummary }) {
  const router = useRouter();
  const lift = useCardLift();
  return (
    <AnimatedPressable
      accessibilityRole="link"
      onPress={() => router.push(`/d/${debate.id}`)}
      className="flex-col gap-2 rounded-[16px] border border-line bg-card px-6 py-5"
      style={lift.style}
      {...lift.props}
    >
      <Txt size={11} tone="ink3">
        {`Featured today · ${timeAgo(debate.createdAt)}`}
      </Txt>
      <Txt size={19} weight="semibold" tone="ink" auto className="tracking-[-0.01em]">
        {debate.title}
      </Txt>
      <Txt size={12} tone="ink3" className="tabular-nums">
        {debate.mindsChanged === 1 ? '1 mind changed' : `${debate.mindsChanged.toLocaleString()} minds changed`}
      </Txt>
    </AnimatedPressable>
  );
}
