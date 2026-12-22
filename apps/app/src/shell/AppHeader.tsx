import { Pressable, View } from 'react-native';
import { useBreakpoints } from '../ui/useBreakpoints';
import { AccountSlot } from './AccountSlot';
import { LogoLink } from './LogoLink';
import { MenuIcon } from './MenuIcon';
import { SearchEntry } from './SearchEntry';
import { StartButton } from './StartButton';

/** The one bar every page shares: the way back, the way to search, and the two things you can do from anywhere. */
export function AppHeader({
  top,
  menuOpen,
  onMenu,
  accountOpen,
  onAccount,
}: {
  /** Room for the status bar, 0 on the web. */
  top: number;
  menuOpen: boolean;
  onMenu: () => void;
  accountOpen: boolean;
  onAccount: () => void;
}) {
  const { narrow, wide } = useBreakpoints();

  return (
    // An opaque card: nothing scrolls under the bar, so glass would only lighten it.
    <View className="z-40 shrink-0 border-b border-line bg-card" style={{ paddingTop: top }}>
      <View className="h-[56px] flex-row items-center gap-3 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={menuOpen ? (wide ? 'Hide the menu' : 'Close the menu') : 'Open the menu'}
          accessibilityState={{ expanded: menuOpen }}
          aria-controls="side"
          onPress={onMenu}
          className="h-8 w-8 -ms-1.5 items-center justify-center"
        >
          <MenuIcon open={menuOpen} />
        </Pressable>
        <LogoLink />
        <View className={`min-w-0 flex-1 flex-row justify-center ${narrow ? 'px-1.5' : 'px-4'}`}>
          <SearchEntry narrow={narrow} />
        </View>
        <StartButton narrow={narrow} />
        <AccountSlot onPress={onAccount} open={accountOpen} />
      </View>
    </View>
  );
}
