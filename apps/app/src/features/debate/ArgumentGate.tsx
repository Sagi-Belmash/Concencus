import { Platform, View } from 'react-native';
import { AnswerFirst } from './AnswerFirst';
import { GateColumn } from './GateColumn';
import { answerFirstText } from './voteGate';
import { Txt } from '../../ui/Txt';
import { useBreakpoints } from '../../ui/useBreakpoints';
import { blurStyle, gateFadeStyle } from '../../ui/webStyles';

/**
 * Where the arguments go before the reader has picked a side. On the web it is
 * the shape of two columns of arguments, blurred and emptied, with "Answer
 * first" over it; native cannot blur, so it gets the plain card. Either way the
 * arguments are not loaded until the reader is allowed to read them.
 */
export function ArgumentGate({ argumentCount }: { argumentCount: number }) {
  // The two columns stack once the page is phone-width, the way the real ones do.
  const { wide } = useBreakpoints();
  return (
    <View>
      {Platform.OS !== 'web' ? (
        <AnswerFirst argumentCount={argumentCount} />
      ) : (
        <View className="relative">
          <View
            className={`items-start ${wide ? 'flex-row gap-4' : 'flex-col gap-3'}`}
            style={[blurStyle(6), { opacity: 0.4 }]}
            accessible={false}
            pointerEvents="none"
          >
            <GateColumn side="A" />
            <GateColumn side="B" />
          </View>
          <View className="absolute inset-0 items-center pt-[86px] px-2" style={gateFadeStyle()} pointerEvents="none">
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
