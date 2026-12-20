import { View } from 'react-native';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';

/**
 * A keyboard or a screen reader cannot hold a tile down, so choosing one asks
 * first. The answer is the same vote.
 */
export function VoteConfirm({ label, onClose, onConfirm }: { label: string; onClose: () => void; onConfirm: () => void }) {
  return (
    <Sheet open onClose={onClose} title={`Vote for ${label}?`}>
      <Txt size={14} tone="ink2" auto className="mt-3 leading-[21px]">
        Your first vote is permanent. After it, the only way to switch is an argument that changes your mind.
      </Txt>
      <View className="mt-5 flex-row flex-wrap justify-end gap-2">
        <Button label="Cancel" variant="ghost" onPress={onClose} />
        <Button label={`Vote for ${label}`} variant="solid" size="lg" onPress={onConfirm} />
      </View>
    </Sheet>
  );
}
