import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Txt } from './Txt';

/** A neutral tag for a state rather than a side: "Closed", "author later changed their mind". */
export function Tag({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <View className="h-[22px] flex-row items-center gap-1.5 rounded-[7px] bg-raised px-[9px]">
      {icon}
      <Txt size={11} tone="ink2" numberOfLines={1}>
        {children}
      </Txt>
    </View>
  );
}
