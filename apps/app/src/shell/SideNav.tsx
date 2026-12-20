import { Link, usePathname, useRouter } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useAuthState } from '../auth';
import { useCategories } from '../hooks/useCategories';
import { useMe } from '../hooks/useMe';
import { hashtag } from '../lib/hashtag';
import { useFeedStore } from '../stores/feedStore';
import { Icon, type IconName } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import { Txt } from '../ui/Txt';

export type NavKey = 'your-feed' | 'trending' | 'new' | `cat:${string}` | 'your-profile' | 'settings' | 'moderation' | 'sign-in';

interface Item {
  key: NavKey;
  label: string;
  icon?: IconName;
  go: () => void;
}

/** Which menu row is the one you are on. */
export function useActiveNav(): NavKey | null {
  const pathname = usePathname();
  const category = useFeedStore((state) => state.category);
  const navPick = useFeedStore((state) => state.navPick);
  if (pathname === '/profile') return 'your-profile';
  if (pathname === '/settings') return 'settings';
  if (pathname.startsWith('/admin')) return 'moderation';
  if (pathname === '/') {
    if (category) return `cat:${category}`;
    return navPick ?? 'your-feed';
  }
  return 'your-feed';
}

function NavRow({ item, active, onNavigate }: { item: Item; active: boolean; onNavigate?: () => void }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={active ? `${item.label}, current page` : item.label}
      accessibilityState={{ selected: active }}
      onPress={() => {
        item.go();
        onNavigate?.();
      }}
      className={`h-[34px] flex-row items-center gap-[10px] rounded-[8px] px-[10px] ${active ? 'bg-raised' : 'bg-transparent'}`}
    >
      {item.icon ? <Icon name={item.icon} size={18} className="text-solid" /> : null}
      <Txt size={13} weight={active ? 'medium' : 'normal'} tone="ink" numberOfLines={1}>
        {item.label}
      </Txt>
    </Pressable>
  );
}

/**
 * The sections: the feed and its sorts, the discussions, and you. It sits beside
 * the page on a wide screen and slides in as a drawer on a phone.
 */
export function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const { signedIn } = useAuthState();
  const active = useActiveNav();
  const categories = useCategories().data ?? [];
  const me = useMe().data;
  const isModerator = me?.role === 'moderator' || me?.role === 'admin';
  const { setSort, setCategory, setNavPick } = useFeedStore();

  const toFeed = (pick: 'trending' | 'new' | null) => {
    setCategory(null);
    if (pick) setNavPick(pick);
    setSort(pick ?? 'trending');
    router.push('/');
  };

  const feed: Item[] = [
    { key: 'your-feed', label: 'Your feed', icon: 'home', go: () => toFeed(null) },
    { key: 'trending', label: 'Trending', icon: 'trending', go: () => toFeed('trending') },
    { key: 'new', label: 'New', icon: 'clock', go: () => toFeed('new') },
  ];
  const discussions: Item[] = categories.map((category) => ({
    key: `cat:${category.slug}`,
    label: hashtag(category.name),
    go: () => {
      setCategory(category.slug);
      router.push('/');
    },
  }));
  const you: Item[] = signedIn
    ? [
        { key: 'your-profile', label: 'Your profile', icon: 'user', go: () => router.push('/profile') },
        { key: 'settings', label: 'Settings', icon: 'settings', go: () => router.push('/settings') },
        ...(isModerator ? [{ key: 'moderation' as const, label: 'Moderation', icon: 'shield' as const, go: () => router.push('/admin') }] : []),
      ]
    : [{ key: 'sign-in', label: 'Sign in', icon: 'user', go: () => router.push('/sign-in') }];

  const section = (label: string | null, items: Item[]) => (
    <View>
      {label ? (
        <Txt size={11} tone="ink3" className="mb-1.5 mt-5 px-[10px]">
          {label}
        </Txt>
      ) : null}
      <View className="gap-0.5">
        {items.map((item) => (
          <NavRow key={item.key} item={item} active={active === item.key} onNavigate={onNavigate} />
        ))}
      </View>
    </View>
  );

  return (
    <ScrollView className="flex-1" contentContainerClassName="gap-0 p-3" showsVerticalScrollIndicator={false}>
      {section(null, feed)}
      {section('Your discussions', discussions)}
      {section('You', you)}
    </ScrollView>
  );
}

/** The wordmark: back to the feed from anywhere. */
export function LogoLink() {
  return (
    <Link href="/" asChild>
      <Pressable accessibilityRole="link" accessibilityLabel="Consensus, back to the feed" className="flex-row items-center gap-[9px]">
        <Logo height={23} />
      </Pressable>
    </Link>
  );
}
