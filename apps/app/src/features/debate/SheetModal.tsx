import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';

type Props = { visible: boolean; onClose: () => void; children: ReactNode };

/** Bottom sheet stand-in until packages/ui ships Sheet. */
export function SheetModal({ visible, onClose, children }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end"
      >
        <Pressable className="absolute inset-0 bg-fg/40" onPress={onClose} accessibilityLabel="Close" />
        <View className="w-full max-w-xl self-center gap-4 rounded-t-3xl bg-bg p-6 pb-10">{children}</View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
