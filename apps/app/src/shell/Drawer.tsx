import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, I18nManager, Modal, Platform, Pressable, View } from 'react-native';
import { AnimatedView } from '../ui/animated';
import { DRAWER_WIDTH, HEADER_HEIGHT } from './layout';
import { SideNav } from './SideNav';

/** The menu over the page, for a screen too narrow to hold it beside. */
export function Drawer({ open, onClose, top }: { open: boolean; onClose: () => void; top: number }) {
  const slide = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(false);

  // The web does not wire the Modal's back button to Escape, so it needs its own ear.
  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) setMounted(true);
    Animated.timing(slide, { toValue: open ? 1 : 0, duration: 240, easing: Easing.bezier(0.3, 0.8, 0.4, 1), useNativeDriver: true }).start(
      ({ finished }) => {
        if (finished && !open) setMounted(false);
      },
    );
  }, [open, slide]);

  if (!mounted) return null;
  // It slides in from the reading side and stops just short of fully hidden.
  const offscreen = (DRAWER_WIDTH + 12) * (I18nManager.isRTL ? 1 : -1);

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 bg-scrim">
        <Pressable accessibilityLabel="Close the menu" accessibilityRole="button" onPress={onClose} className="absolute inset-0" />
        <AnimatedView
          accessibilityRole="dialog"
          className="absolute bottom-0 start-0 w-[264px] max-w-[82vw] border-e border-line bg-card shadow-drawer"
          style={{ top: top + HEADER_HEIGHT, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [offscreen, 0] }) }] }}
        >
          <SideNav onNavigate={onClose} />
        </AnimatedView>
      </View>
    </Modal>
  );
}
