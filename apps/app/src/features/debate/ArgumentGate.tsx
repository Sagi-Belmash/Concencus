import { Platform, View } from 'react-native';
import { AnswerFirst } from './AnswerFirst';
import { answerFirstText } from './voteGate';
import { Txt } from '../../ui/Txt';
import { blurStyle, gateFadeStyle } from '../../ui/webStyles';

/**
 * Where the arguments go before the reader has picked a side. On the web it is
 * the shape of two columns of arguments, blurred and emptied, with "Answer
 * first" over it; native cannot blur, so it gets the plain card. Either way the
 * arguments are not loaded until the reader is allowed to read them.
 */
export function ArgumentGate({ argumentCount }: { argumentCount: number }) {
  return (
    <View className="mt-[26px]">
      <View className="mb-[14px] flex-row items-center">
        <Txt size={15} weight="semibold" tone="ink" className="tracking-[-0.01em]">
          Arguments
        </Txt>
      </View>
      {Platform.OS !== 'web' ? (
        <AnswerFirst argumentCount={argumentCount} />
      ) : (
        <View className="relative">
          <View
            className="flex-row items-start gap-4"
            style={[blurStyle(6), { opacity: 0.4 }]}
            accessible={false}
            pointerEvents="none"
          >
            <GateColumn side="A" />
            <GateColumn side="B" />
          </View>
          <View className="absolute top-0 bottom-0 left-0 right-0 items-center pt-[86px] px-2" style={gateFadeStyle()} pointerEvents="none">
            <View className="flex-col items-center gap-[10px]">
              <Txt size={16} weight="semibold" tone="ink">
                Answer first
              </Txt>
              <Txt size={13} tone="ink2" className="max-w-[300px] text-center leading-5">
                {answerFirstText(argumentCount)}
              </Txt>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

/** One column of the arguments that are not being shown: a heading and two empty cards. */
function GateColumn({ side }: { side: 'A' | 'B' }) {
  return (
    <View className="min-w-0 flex-1 flex-col gap-3">
      <View className="flex-row items-center gap-[9px]">
        <View className="h-[22px] w-[86px] rounded-[7px] bg-raised" />
        <View className="h-[11px] w-[70px] rounded-[4px] bg-raised" />
      </View>
      {[0, 1].map((i) => (
        <View
          key={i}
          className={`gap-[10px] rounded-[14px] border border-line bg-card p-4 ${side === 'A' ? 'border-s-[3px] border-s-sideA' : 'border-s-[3px] border-s-sideBEdge'}`}
        >
          <View className="flex-row items-center gap-[9px]">
            <View className="h-[26px] w-[26px] rounded-[9px] bg-avatar" />
            <View className="h-[12px] w-[84px] rounded-[4px] bg-raised" />
            <View className="h-[22px] w-[70px] rounded-[7px] bg-raised" />
          </View>
          <View className="h-[14px] w-full rounded-[4px] bg-raised" />
          <View className="h-[14px] w-[82%] rounded-[4px] bg-raised" />
          <View className="flex-row gap-[6px]">
            <View className="h-[30px] w-[58px] rounded-[9px] border border-line" />
            <View className="h-[30px] w-[74px] rounded-[9px] border border-line" />
          </View>
        </View>
      ))}
    </View>
  );
}
