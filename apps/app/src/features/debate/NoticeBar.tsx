import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Icon, type IconName } from '../../ui/Icon';
import { Txt } from '../../ui/Txt';

/** A quiet strip between the question and the arguments: the one thing to know about this debate. */
export function NoticeBar({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <View className="mt-4 flex-row items-center gap-[10px] rounded-[12px] bg-raised p-[14px]">
      <Icon name={icon} size={15} className="shrink-0 text-ink3" />
      <Txt size={13} tone="ink2" auto className="flex-1 leading-5">
        {children}
      </Txt>
    </View>
  );
}
