import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Txt } from '../../ui/Txt';

/** One of the boxes beside the feed: a title over a few short lines. The last one grows into leftover room. */
export function RailCard({ title, grow = false, children }: { title: string; grow?: boolean; children: ReactNode }) {
  return (
    <View className={`min-w-0 rounded-[14px] border border-line bg-card p-4 ${grow ? 'flex-[1_1_258px]' : 'flex-[0_1_258px]'}`}>
      <Txt size={13} weight="semibold" tone="ink" heading={2} className="mb-[14px]">
        {title}
      </Txt>
      <View className="gap-[14px]">{children}</View>
    </View>
  );
}
