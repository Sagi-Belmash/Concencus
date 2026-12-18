import { DAILY_DEBATE_LIMIT } from '@consensus/shared';
import { Text } from 'react-native';

type Props = { createdToday: number | undefined };

export function DailyLimitNote({ createdToday }: Props) {
  if (createdToday === undefined) return null;
  const reached = createdToday >= DAILY_DEBATE_LIMIT;
  return (
    <Text className={`text-sm ${reached ? 'font-semibold text-danger' : 'text-muted'}`}>
      {reached
        ? `You've started ${DAILY_DEBATE_LIMIT} debates today. Come back tomorrow.`
        : `${createdToday} of ${DAILY_DEBATE_LIMIT} debates today`}
    </Text>
  );
}
