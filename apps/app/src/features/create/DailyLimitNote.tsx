import { DAILY_DEBATE_LIMIT } from '@consensus/shared';
import { Txt } from '../../ui/Txt';

/** "2 of 3 debates today", beside the publish button. Nothing until the count is known. */
export function DailyLimitNote({ createdToday }: { createdToday: number | undefined }) {
  if (createdToday === undefined) return null;
  return (
    <Txt size={12} tone="ink3" className="tabular-nums">
      {createdToday} of {DAILY_DEBATE_LIMIT} debates today
    </Txt>
  );
}
