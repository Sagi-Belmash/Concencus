import type { DebateSummary } from '@consensus/shared';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import { Txt } from '../../ui/Txt';

/** A debate's title, and a line under it saying why it is here. */
export function RailItem({ debate, onOpen, children }: { debate: DebateSummary; onOpen: (debate: DebateSummary) => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => onOpen(debate)} className="flex-col">
      <Txt size={13} tone="ink" className="leading-[18px]" auto>
        {debate.title}
      </Txt>
      {children}
    </Pressable>
  );
}
