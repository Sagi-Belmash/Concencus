import { View } from 'react-native';
import { answerFirstText } from './voteGate';
import { Txt } from '../../ui/Txt';

/** "Answer first" on a page with no room to blur the arguments: a card that says why there is nothing to read. */
export function AnswerFirst({ argumentCount }: { argumentCount: number }) {
  return (
    <View className="items-center gap-[10px] rounded-[16px] border border-line bg-card px-6 py-10">
      <Txt size={16} weight="semibold" tone="ink">
        Answer first
      </Txt>
      <Txt size={13} tone="ink2" className="max-w-[300px] text-center leading-5">
        {answerFirstText(argumentCount)}
      </Txt>
    </View>
  );
}
