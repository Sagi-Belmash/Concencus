import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, I18nManager, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccountMenu } from './AccountMenu';
import { AppHeader } from './AppHeader';
import { SideNav } from './SideNav';
import { useBreakpoints } from '../ui/useBreakpoints';
import { AnimatedView } from '../ui/animated';

const MENU_WIDTH = 240;
const DRAWER_WIDTH = 264;
/** The header's own height, without the status bar. */
export const HEADER_HEIGHT = 56;

/**
 * Everything around a page: the header on top, the section menu beside it on a
 * wide screen or in a drawer on a phone, and the page itself in the rest.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { wide } = useBreakpoints();
  const top = useSafeAreaInsets().top;
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const menuWidth = useRef(new Animated.Value(wide ? MENU_WIDTH : 0)).current;
  const showMenu = wide && !collapsed;

  // The menu folds away and the page takes the room back.
  useEffect(() => {
    Animated.timing(menuWidth, { toValue: showMenu ? MENU_WIDTH : 0, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  }, [showMenu, menuWidth]);

  const menuOpen = wide ? showMenu : drawer;

  return (
    <View className="relative flex-1 flex-col bg-ground">
      <AppHeader
        top={top}
        menuOpen={menuOpen}
        onMenu={() => (wide ? setCollapsed((value) => !value) : setDrawer((value) => !value))}
        accountOpen={account}
        onAccount={() => setAccount((value) => !value)}
      />
      <View className="min-h-0 flex-1 flex-row">
        {wide ? (
          <AnimatedView className="shrink-0 overflow-hidden border-e border-line bg-card" style={{ width: menuWidth }}>
            <View className="flex-1" style={{ width: MENU_WIDTH }}>
              <SideNav />
            </View>
          </AnimatedView>
        ) : null}
        <View className="min-w-0 flex-1">{children}</View>
      </View>
      <AccountMenu top={top + HEADER_HEIGHT + 6} open={account} onClose={() => setAccount(false)} />
      {wide ? null : <Drawer open={drawer} onClose={() => setDrawer(false)} top={top} />}
    </View>
  );
}

/** The menu over the page, for a screen too narrow to hold it beside. */
function Drawer({ open, onClose, top }: { open: boolean; onClose: () => void; top: number }) {
  const slide = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (open) setMounted(true);
    Animated.timing(slide, { toValue: open ? 1 : 0, duration: open ? 240 : 200, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(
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
        <Pressable accessibilityLabel="Close the menu" accessibilityRole="button" onPress={onClose} className="absolute top-0 bottom-0 left-0 right-0" />
        <AnimatedView
          className="absolute bottom-0 start-0 w-[264px] max-w-[82vw] border-e border-line bg-card shadow-menu"
          style={{ top: top + HEADER_HEIGHT, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [offscreen, 0] }) }] }}
        >
          <SideNav onNavigate={onClose} />
        </AnimatedView>
      </View>
    </Modal>
  );
}
