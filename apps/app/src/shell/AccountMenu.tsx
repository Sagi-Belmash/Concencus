import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthState } from '../auth';
import { useMe } from '../hooks/useMe';
import { useTheme, type ThemePreference } from '../theme';
import { Avatar } from '../ui/Avatar';
import { Icon, type IconName } from '../ui/Icon';
import { Txt } from '../ui/Txt';
import { AnimatedView } from '../ui/animated';

const CHOICES: { key: ThemePreference; icon: IconName; label: string }[] = [
  { key: 'system', icon: 'monitor', label: 'Match system' },
  { key: 'light', icon: 'sun', label: 'Light' },
  { key: 'dark', icon: 'moon', label: 'Dark' },
];

/** Your picture. Pressed, it opens the menu under it. */
export function AccountButton({ onPress, open }: { onPress: () => void; open: boolean }) {
  const { signedIn } = useAuthState();
  const me = useMe().data;

  if (!signedIn) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Your account"
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      className="rounded-[10px]"
    >
      <Avatar url={me?.avatarUrl} name={me?.displayName ?? me?.username ?? ''} size={28} />
    </Pressable>
  );
}

/** The menu under your picture: where you are, how it looks, and the way out. */
export function AccountMenu({ top, open, onClose }: { top: number; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { signOut } = useAuthState();
  const me = useMe().data;
  const { preference, setPreference } = useTheme();
  const fade = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) setMounted(true);
    Animated.timing(fade, { toValue: open ? 1 : 0, duration: open ? 170 : 120, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(
      ({ finished }) => {
        if (finished && !open) setMounted(false);
      },
    );
  }, [open, fade]);

  if (!mounted) return null;

  const go = (path: '/profile' | '/settings') => {
    onClose();
    router.push(path);
  };

  return (
    <>
      <Pressable accessibilityLabel="Close the menu" accessibilityRole="button" onPress={onClose} className="absolute top-0 bottom-0 left-0 right-0 z-[60]" />
      <AnimatedView
        className="absolute end-4 z-[60] w-[248px] rounded-[14px] border border-line bg-card p-2 shadow-menu"
        style={{ top, opacity: fade }}
        accessible
        accessibilityRole="menu"
        accessibilityLabel="Your account"
      >
        <View className="flex-row items-center gap-[9px] px-[10px] pb-2.5 pt-2">
          <Avatar url={me?.avatarUrl} name={me?.displayName ?? me?.username ?? ''} size={32} />
          <View className="min-w-0">
            <Txt size={13} weight="semibold" tone="ink" numberOfLines={1} auto>
              {me?.displayName ?? me?.username ?? ''}
            </Txt>
            {me?.email ? (
              <Txt size={11} tone="ink2" numberOfLines={1}>
                {me.email}
              </Txt>
            ) : null}
          </View>
        </View>
        <Rule />
        <MenuRow label="Your profile" onPress={() => go('/profile')} />
        <MenuRow label="Settings" onPress={() => go('/settings')} />
        <Rule />
        <View className="flex-row items-center gap-[10px] px-[10px] py-1.5">
          <Txt size={13} tone="ink2">
            Appearance
          </Txt>
          <View className="ms-auto flex-row gap-1" accessibilityRole="radiogroup" accessibilityLabel="Theme">
            {CHOICES.map((choice) => {
              const on = preference === choice.key;
              return (
                <Pressable
                  key={choice.key}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={choice.label}
                  onPress={() => setPreference(choice.key)}
                  className={`h-[30px] w-[30px] items-center justify-center rounded-[8px] ${on ? 'border border-line bg-raised' : 'border border-transparent bg-transparent'}`}
                >
                  <Icon name={choice.icon} size={16} className={on ? 'text-ink' : 'text-ink3'} />
                </Pressable>
              );
            })}
          </View>
        </View>
        <Rule />
        <MenuRow label="Sign out" onPress={() => void signOut()} />
      </AnimatedView>
    </>
  );
}

function Rule() {
  return <View className="mx-0.5 my-1.5 h-[1px] bg-line" />;
}

function MenuRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="menuitem" onPress={onPress} className="rounded-[9px] px-[10px] py-[9px]">
      <Txt size={13} tone="ink">
        {label}
      </Txt>
    </Pressable>
  );
}
