import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Txt } from '../../ui/Txt';

/** One of the boxes beside the form: a title over a few short lines. */
export function RailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="rounded-[14px] bg-card p-5">
      <Txt size={13} weight="semibold" tone="ink" className="mb-3">
        {title}
      </Txt>
      {children}
    </View>
  );
}
