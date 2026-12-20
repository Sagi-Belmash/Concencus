import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Side } from '@consensus/shared';
import { Txt } from './Txt';

/** Which side a post argues for, as a small tag: its colour as a dot, so the label stays readable. */
export function SideTag({ side, label, muted = false }: { side: Side; label: string; muted?: boolean }) {
  return (
    <View className={`h-[22px] flex-row items-center gap-1.5 rounded-[7px] px-[9px] ${muted ? 'border border-line bg-transparent' : 'bg-raised'}`}>
      <View className={`h-[7px] w-[7px] rounded-[3px] ${side === 'A' ? 'bg-sideA' : 'bg-sideB'}`} />
      <Txt size={11} weight="medium" tone={muted ? 'ink3' : 'ink2'} numberOfLines={1} auto>
        {label}
      </Txt>
    </View>
  );
}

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
