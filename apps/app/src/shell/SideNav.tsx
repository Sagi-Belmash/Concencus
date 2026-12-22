import { usePathname, useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useAuthState } from '../auth';
import { useCategories } from '../hooks/useCategories';
import { useMe } from '../hooks/useMe';
import { hashtag } from '../lib/hashtag';
import { useFeedStore } from '../stores/feedStore';
import { Txt } from '../ui/Txt';
import { NavRow } from './NavRow';
import type { NavItem, NavKey } from './nav';

/** Which menu row is the one you are on. Screens the prototype's map does not name mark nothing. */
export function useActiveNav(): NavKey | null {
  const pathname = usePathname();
  const category = useFeedStore((state) => state.category);
  const navPick = useFeedStore((state) => state.navPick);
  if (pathname === '/') {
    if (category) return `cat:${category}`;
    return navPick ?? 'your-feed';
  }
  // A debate and its arguments read as the feed; editing one is its own screen.
  if (pathname.startsWith('/d/')) return pathname.endsWith('/edit') ? null : 'your-feed';
  if (pathname === '/search') return 'your-feed';
  if (pathname === '/profile' || pathname.startsWith('/u/')) return 'your-profile';
  if (pathname === '/settings') return 'settings';
  if (pathname.startsWith('/admin')) return 'moderation';
  return null;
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
    // navigate, not push: pressing the row you are on must not stack another feed.
    router.navigate('/');
  };

  const feed: NavItem[] = [
    { key: 'your-feed', label: 'Your feed', icon: 'home', go: () => toFeed(null) },
    { key: 'trending', label: 'Trending', icon: 'trending', go: () => toFeed('trending') },
    { key: 'new', label: 'New', icon: 'clock', go: () => toFeed('new') },
  ];
  const discussions: NavItem[] = [
    ...categories.map((category): NavItem => ({
      key: `cat:${category.slug}`,
      label: hashtag(category.name),
      go: () => {
        setCategory(category.slug);
        // navigate, not push: the topic and the feed are the one screen.
        router.navigate('/');
      },
    })),
    // The search screen lists every topic, so it stands in for the prototype's own topics page.
    { key: 'browse-discussions', label: 'Browse all discussions', dim: true, go: () => router.push('/search') },
  ];
  const you: NavItem[] = signedIn
    ? [
        { key: 'your-profile', label: 'Your profile', icon: 'user', go: () => router.push('/profile') },
        { key: 'settings', label: 'Settings', icon: 'settings', go: () => router.push('/settings') },
        ...(isModerator ? [{ key: 'moderation' as const, label: 'Moderation', icon: 'shield' as const, go: () => router.push('/admin') }] : []),
      ]
    : [{ key: 'sign-in', label: 'Sign in', icon: 'user', go: () => router.push('/sign-in') }];

  const section = (label: string | null, items: NavItem[]) => (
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
