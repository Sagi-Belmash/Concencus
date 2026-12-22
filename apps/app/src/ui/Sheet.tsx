import { useEffect, useRef, type ReactNode } from 'react';
import { Modal, Platform, Pressable, View, type HostInstance } from 'react-native';
import { Txt } from './Txt';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/**
 * A question that has to be answered before anything else can do. A card in
 * the middle of the page at every width, over a scrim that closes it.
 *
 * For the keyboard, the sheet takes the focus when it opens and gives it back
 * when it closes, and Escape closes it: react-native-web does not wire the
 * Modal's own close request to the key.
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const card = useRef<HostInstance | null>(null);
  // The last close to be asked for: callers pass a new function every render, and re-arming the listeners on each one would pull the focus back.
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open || Platform.OS !== 'web') return;
    const back = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current();
    };
    document.addEventListener('keydown', onKey);
    // The first control takes the focus, as the design's sheet gives it to its first one. A field goes
    // further and raises the phone's keyboard, so it only takes it from somebody using the keyboard.
    const root = card.current as unknown as HTMLElement | null;
    const first = (selector: string) => root?.querySelector<HTMLElement>(selector) ?? null;
    const field = document.documentElement.dataset.input === 'keyboard' ? first('input, textarea') : null;
    (field ?? first('[role="button"], [tabindex="0"]'))?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      back?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 items-center justify-center bg-scrim px-6" accessibilityViewIsModal>
        <Pressable accessibilityLabel="Close" accessibilityRole="button" onPress={onClose} className="absolute inset-0" />
        <View ref={card} className="w-full max-w-[440px] rounded-[18px] bg-card p-6 shadow-sheet">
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
