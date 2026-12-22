import type { ArgumentSort, DebateDetail, Side } from '@consensus/shared';
import { otherSide } from '@consensus/shared';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Segmented, type TabItem } from '../../ui/Tabs';
import { Txt } from '../../ui/Txt';
import { useBreakpoints } from '../../ui/useBreakpoints';
import { ArgumentColumn } from './ArgumentColumn';
import { ArgumentGate } from './ArgumentGate';
import { mustVoteToRead } from './voteGate';

const SORTS: readonly TabItem<ArgumentSort>[] = [
  { key: 'top', label: 'Top' },
  { key: 'new', label: 'New' },
  { key: 'persuasive', label: 'Persuasive' },
];
const sides = (labelA: string, labelB: string): readonly TabItem<Side>[] => [
  { key: 'A', label: labelA },
  { key: 'B', label: labelB },
];

/** The arguments, a column a side. Held back until the reader has picked a side. */
export function ArgumentsSection({ debate }: { debate: DebateDetail }) {
  const { wide } = useBreakpoints();
  const [sort, setSort] = useState<ArgumentSort>('top');
  const [side, setSide] = useState<Side>(debate.myStance ? otherSide(debate.myStance) : 'A');
  const prevStance = useRef(debate.myStance);

  // Right after the first vote, send phones to the other side's arguments.
  useEffect(() => {
    if (prevStance.current === null && debate.myStance !== null) setSide(otherSide(debate.myStance));
    prevStance.current = debate.myStance;
  }, [debate.myStance]);

  // A finished debate keeps its arguments on show, quietly, and needs no sorting.
  const tone = debate.status === 'open' ? '' : ' opacity-70';

  return (
    <View className="mt-[26px]">
      <View className="mb-[14px] flex-row items-center gap-[10px]">
        <Txt size={15} weight="semibold" tone="ink" heading={2}>
          Arguments
        </Txt>
        <View className="flex-1" />
        {/* The sort keeps its place above the gate: the locked columns are blurred, the heading row is not. */}
        {debate.status !== 'closed' ? (
          <Segmented options={SORTS} value={sort} onChange={setSort} label="Sort arguments" variant="bare" />
        ) : null}
      </View>
      {mustVoteToRead(debate) ? (
        <ArgumentGate argumentCount={debate.counts.argumentCount} />
      ) : wide ? (
        <View className={`flex-row items-start gap-4${tone}`}>
          <ArgumentColumn debate={debate} side="A" sort={sort} />
          <ArgumentColumn debate={debate} side="B" sort={sort} />
        </View>
      ) : (
        <View className={`flex-col gap-3${tone}`}>
          <Segmented options={sides(debate.sideALabel, debate.sideBLabel)} value={side} onChange={setSide} label="Which side's arguments" size="md" />
          <ArgumentColumn key={side} debate={debate} side={side} sort={sort} />
        </View>
      )}
    </View>
  );
}
