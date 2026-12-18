import type { DebateDetail, Side } from '@consensus/shared';
import { otherSide } from '@consensus/shared';
import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { ArgumentColumn } from './ArgumentColumn';
import { SideSwitcher } from './SideSwitcher';
import { mustVoteToRead, VoteToReadGate } from './VoteToReadGate';

const TWO_COLUMN_MIN_WIDTH = 768;

type Props = { debate: DebateDetail };

export function ArgumentsSection({ debate }: Props) {
  const { width } = useWindowDimensions();
  const [side, setSide] = useState<Side>(debate.myStance ? otherSide(debate.myStance) : 'A');
  const prevStance = useRef(debate.myStance);

  // Right after the first vote, send phones to the other side's arguments.
  useEffect(() => {
    if (prevStance.current === null && debate.myStance !== null) setSide(otherSide(debate.myStance));
    prevStance.current = debate.myStance;
  }, [debate.myStance]);

  if (mustVoteToRead(debate)) return <VoteToReadGate debate={debate} />;
  if (width >= TWO_COLUMN_MIN_WIDTH) {
    return (
      <View className="flex-row gap-4">
        <ArgumentColumn debate={debate} side="A" showTitle />
        <ArgumentColumn debate={debate} side="B" showTitle />
      </View>
    );
  }
  return (
    <View className="gap-3">
      <SideSwitcher debate={debate} value={side} onChange={setSide} />
      <ArgumentColumn key={side} debate={debate} side={side} showTitle={false} />
    </View>
  );
}
