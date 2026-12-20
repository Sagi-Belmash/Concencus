import type { ReactNode } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Txt } from './Txt';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/** A question that has to be answered before anything else can happen. Centred on a wide screen, a sheet from the bottom on a phone. */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const { width } = useWindowDimensions();
  const wide = width >= 640;
  const bottom = useSafeAreaInsets().bottom;

  if (!open) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className={`flex-1 items-center bg-scrim px-6 ${wide ? 'justify-center' : 'justify-end'}`} accessibilityViewIsModal>
        <Pressable accessibilityLabel="Close" accessibilityRole="button" onPress={onClose} className="absolute top-0 bottom-0 left-0 right-0" />
        <View
          className={`w-full max-w-[440px] border border-line bg-card p-6 ${wide ? 'rounded-[18px] shadow-sheet' : 'rounded-t-[18px]'}`}
          style={wide ? undefined : { paddingBottom: 24 + bottom }}
        >
          {title ? (
            <Txt size={17} weight="semibold" tone="ink" className="tracking-[-0.01em]">
              {title}
            </Txt>
          ) : null}
          {children}
        </View>
      </View>
    </Modal>
  );
}
