import type { DebateDetail, Side } from '@consensus/shared';
import { View } from 'react-native';
import { MindsCount, SplitBar } from '../../ui/SplitBar';
import { Txt } from '../../ui/Txt';
import { percentA } from '../../lib/format';

const HOUR_MS = 3_600_000;

/** Where everyone stands: the split, the counts either way, and the minds changed. */
export function ResultBlock({ debate, myStance = null }: { debate: DebateDetail; myStance?: Side | null }) {
  const { votesA, votesB, changesToA, changesToB } = debate.counts;
  const pctA = percentA(votesA, votesB);
  const label = (side: Side) => (side === 'A' ? debate.sideALabel : debate.sideBLabel);
  const waitMs = debate.nextMindChangeAt ? new Date(debate.nextMindChangeAt).getTime() - Date.now() : 0;
  const cooldown = waitMs > 0 ? ` You can change your mind again in ${Math.ceil(waitMs / HOUR_MS)}h.` : '';

  return (
    <View className="mt-[22px] flex-row flex-wrap items-center gap-7">
      <View className="min-w-0 flex-[1_1_340px]">
        <View className="mb-2 flex-row items-baseline justify-between gap-3">
          <View className="min-w-0 flex-row items-baseline gap-2">
            <Txt size={22} weight="bold" tone="ink" className="tabular-nums tracking-[-0.02em]">
              {pctA}%
            </Txt>
            <Txt size={13} tone="ink2" auto numberOfLines={1}>
              {debate.sideALabel}
            </Txt>
          </View>
          <View className="min-w-0 flex-row items-baseline gap-2">
            <Txt size={13} tone="ink2" auto numberOfLines={1}>
              {debate.sideBLabel}
            </Txt>
            <Txt size={22} weight="bold" tone="ink" className="tabular-nums tracking-[-0.02em]">
              {100 - pctA}%
            </Txt>
          </View>
        </View>
        <SplitBar votesA={votesA} votesB={votesB} height={10} labels={[debate.sideALabel, debate.sideBLabel]} />
        <Txt size={11} tone="ink3" auto className="mt-2 tabular-nums">
          {votesA.toLocaleString()} votes · {votesB.toLocaleString()} votes
        </Txt>
      </View>
      <View className="border-s border-line ps-7">
        <MindsCount value={debate.mindsChanged} size={34} iconSize={22} />
        <Txt size={11} tone="ink3" auto className="mt-1.5 leading-4">
          {changesToA.toLocaleString()} moved to {debate.sideALabel} · {changesToB.toLocaleString()} the other way
        </Txt>
      </View>
      {myStance ? (
        <Txt size={12} tone="ink2" auto className="flex-[1_1_100%] border-t border-line pt-[14px] leading-[18px]">
          You are on {label(myStance)}. The only way to switch is an argument that changes your mind — credit the one that
          does it.{cooldown}
        </Txt>
      ) : null}
    </View>
  );
}
