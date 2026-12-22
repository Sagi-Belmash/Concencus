import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthState } from '../auth';
import { AnimatedView } from '../ui/animated';
import { useBreakpoints } from '../ui/useBreakpoints';
import { AccountMenu } from './AccountMenu';
import { AppHeader } from './AppHeader';
import { Drawer } from './Drawer';
import { HEADER_HEIGHT, MENU_WIDTH } from './layout';
import { SideNav } from './SideNav';

/** The prototype's fold: a quick ease-out over the page's width. */
const FOLD = Easing.bezier(0.3, 0.8, 0.4, 1);
/** The css `ease` keyword the fold's 160ms fade rides on. */
const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/**
 * Everything around a page: the header on top, the section menu beside it on a
 * wide screen or in a drawer on a phone, and the page itself in the rest.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { wide } = useBreakpoints();
  const { signedIn } = useAuthState();
  const top = useSafeAreaInsets().top;
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const menuWidth = useRef(new Animated.Value(wide ? MENU_WIDTH : 0)).current;
  const menuFade = useRef(new Animated.Value(wide ? 1 : 0)).current;
  const [folded, setFolded] = useState(false);
  const showMenu = wide && !collapsed;

  // The menu folds away and the page takes the room back; once gone it unmounts,
  // so nothing inside can be read or reached.
  useEffect(() => {
    Animated.parallel([
      Animated.timing(menuWidth, { toValue: showMenu ? MENU_WIDTH : 0, duration: 280, easing: FOLD, useNativeDriver: false }),
      Animated.timing(menuFade, { toValue: showMenu ? 1 : 0, duration: 160, easing: EASE, useNativeDriver: false }),
    ]).start(({ finished }) => {
      if (finished) setFolded(!showMenu);
    });
  }, [showMenu, menuWidth, menuFade]);

  // A session that ends under an open overlay must not leave it up.
  useEffect(() => {
    if (!signedIn) {
      setAccount(false);
      setDrawer(false);
    }
  }, [signedIn]);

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
          // "side" is the target the menu button's aria-controls points at.
          <AnimatedView nativeID="side" className="shrink-0 overflow-hidden bg-card" style={{ width: menuWidth, opacity: menuFade }}>
            {folded ? null : (
              // The end border rides on the fixed-width card, so no line stays behind at width 0.
              <View className="flex-1 border-e border-line bg-card" style={{ width: MENU_WIDTH }}>
                <SideNav />
              </View>
            )}
          </AnimatedView>
        ) : null}
        {/* The page: the main landmark the skip link aims at. */}
        <View className="min-w-0 flex-1" nativeID="main" tabIndex={-1} role="main">
          {children}
        </View>
      </View>
      <AccountMenu top={top + HEADER_HEIGHT + 6} open={account} onClose={() => setAccount(false)} />
      {wide ? null : <Drawer open={drawer} onClose={() => setDrawer(false)} top={top} />}
    </View>
  );
}
