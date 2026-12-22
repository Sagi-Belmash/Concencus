import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { Icon } from '../ui/Icon';
import { Txt } from '../ui/Txt';

/** The search box in the middle of the header: the same field at every width, its words dropped on a phone. */
export function SearchEntry({ narrow }: { narrow: boolean }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Search debates"
      onPress={() => router.push('/search')}
      className={`h-[34px] flex-row items-center gap-[10px] rounded-[9px] border border-border bg-card px-3 ${narrow ? 'w-full' : 'w-full max-w-[560px]'}`}
    >
      <Icon name="search" size={16} className="text-ink3" />
      {narrow ? null : (
        <Txt size={13} tone="ink3">
          Search debates
        </Txt>
      )}
    </Pressable>
  );
}
