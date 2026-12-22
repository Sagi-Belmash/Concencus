import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Txt } from '../../ui/Txt';

/** One of the settings pages' boxes: a title, then whatever belongs to it. */
export function SettingsCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="rounded-[16px] border border-line bg-card p-5">
      <Txt size={15} weight="semibold" tone="ink" heading={2} className="tracking-[-0.01em]">
        {title}
      </Txt>
      {children}
    </View>
  );
}
