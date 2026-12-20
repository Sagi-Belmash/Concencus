import { usePathname, useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useAuthState, signInHref } from '../auth';
import { AccountButton } from './AccountMenu';
import { LogoLink } from './SideNav';
import { MenuIcon } from './MenuIcon';
import { webStyle } from '../ui/webStyles';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Txt } from '../ui/Txt';
import { useBreakpoints } from '../ui/useBreakpoints';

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
    <View className="z-40 shrink-0 border-b border-line bg-card" style={[webStyle({ backgroundColor: 'var(--barGlass)', backdropFilter: 'saturate(180%) blur(14px)' }), { paddingTop: top }]}>
      <View className="h-[56px] flex-row items-center gap-3 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={menuOpen ? (wide ? 'Hide the menu' : 'Close the menu') : 'Open the menu'}
          accessibilityState={{ expanded: menuOpen }}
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

/** The search box in the middle of the header: a field on a wide screen, an icon on a phone. */
function SearchEntry({ narrow }: { narrow: boolean }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Search debates"
      onPress={() => router.push('/search')}
      className={
        narrow
          ? 'h-[34px] w-[34px] items-center justify-center rounded-[9px] border border-border bg-card'
          : 'h-[34px] w-full max-w-[560px] flex-row items-center gap-[10px] rounded-[9px] border border-border bg-card px-3'
      }
    >
      <Icon name="search" size={narrow ? 16 : 17} className="text-ink3" />
      {narrow ? null : (
        <Txt size={13} tone="ink3">
          Search debates
        </Txt>
      )}
    </Pressable>
  );
}

function StartButton({ narrow }: { narrow: boolean }) {
  const router = useRouter();
  if (narrow) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Start a debate"
        onPress={() => router.push('/new')}
        className="h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-solid"
      >
        <Icon name="plus" size={18} className="text-onA" />
      </Pressable>
    );
  }
  return <Button label="Start a debate" variant="solid" onPress={() => router.push('/new')} />;
}

/** Your picture when you are signed in; the way in when you are not. */
function AccountSlot({ onPress, open }: { onPress: () => void; open: boolean }) {
  const { signedIn } = useAuthState();
  const pathname = usePathname();
  const router = useRouter();
  if (signedIn) return <AccountButton onPress={onPress} open={open} />;
  return <Button label="Sign in" variant="solid" onPress={() => router.push(signInHref(pathname))} />;
}
