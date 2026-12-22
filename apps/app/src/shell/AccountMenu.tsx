import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { Modal, Platform, Pressable, View } from 'react-native';
import { useSignOut } from '../auth';
import { useMe } from '../hooks/useMe';
import { useTheme, type ThemePreference } from '../theme';
import { Avatar } from '../ui/Avatar';
import { Icon, type IconName } from '../ui/Icon';
import { Txt } from '../ui/Txt';
import { webStyle } from '../ui/webStyles';
import { MenuRow } from './MenuRow';
import { MenuRule } from './MenuRule';

const CHOICES: { key: ThemePreference; icon: IconName; label: string }[] = [
  { key: 'system', icon: 'monitor', label: 'Match system' },
  { key: 'light', icon: 'sun', label: 'Light' },
  { key: 'dark', icon: 'moon', label: 'Dark' },
];

/**
 * The menu under your picture: where you are, how it looks, and the way out.
 * It is a modal, so Escape and the phone's back button close it, and the
 * keyboard cannot wander behind it. It opens and closes instantly, as the
 * prototype's menu does.
 */
export function AccountMenu({ top, open, onClose }: { top: number; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const signOut = useSignOut();
  const me = useMe().data;
  const { preference, setPreference } = useTheme();

  // The web does not wire the Modal's back button to Escape, so it needs its own ear.
  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const go = (path: '/profile' | '/settings') => {
    onClose();
    router.push(path);
  };

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel="Close the menu" accessibilityRole="button" onPress={onClose} className="absolute inset-0" />
      <View
        className="absolute end-4 w-[248px] rounded-[14px] border border-line bg-card p-2 shadow-menu"
        style={{ top }}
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
              <Txt size={11} tone="ink2" numberOfLines={1} auto>
                {me.email}
              </Txt>
            ) : null}
          </View>
        </View>
        <MenuRule first />
        <MenuRow label="Your profile" onPress={() => go('/profile')} />
        <MenuRow label="Settings" onPress={() => go('/settings')} />
        <MenuRule />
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
                  className={`h-[30px] w-[30px] items-center justify-center rounded-[8px] border ${on ? 'border-line bg-raised' : 'border-transparent bg-transparent hover:bg-raised'}`}
                  style={({ pressed }) => (pressed && !on ? webStyle({ backgroundColor: 'var(--raised)' }) : undefined)}
                >
                  <Icon name={choice.icon} size={16} className={on ? 'text-ink' : 'text-ink3'} />
                </Pressable>
              );
            })}
          </View>
        </View>
        <MenuRule />
        <MenuRow label="Sign out" onPress={() => void signOut()} />
      </View>
    </Modal>
  );
}
