import { Pressable } from 'react-native';
import { Icon } from '../ui/Icon';
import { Txt } from '../ui/Txt';
import { webStyle } from '../ui/webStyles';
import type { NavItem } from './nav';

/** One row of the section menu. Marked, and said to be current, when it is the one you are on. */
export function NavRow({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={active ? `${item.label}, current page` : item.label}
      accessibilityState={{ selected: active }}
      aria-current={active ? 'page' : undefined}
      onPress={() => {
        item.go();
        onNavigate?.();
      }}
      className={`h-[34px] flex-row items-center gap-[10px] rounded-[8px] px-[10px] ${active ? 'bg-raised' : 'bg-transparent hover:bg-raised'}`}
      // Touch reads as a hover: the same raised fill, left to the global press scale otherwise.
      style={({ pressed }) => (pressed && !active ? webStyle({ backgroundColor: 'var(--raised)' }) : undefined)}
    >
      {item.icon ? <Icon name={item.icon} size={18} className="text-solid" /> : null}
      <Txt size={13} weight={active ? 'medium' : 'normal'} tone={item.dim ? 'ink3' : 'ink'} numberOfLines={1}>
        {item.label}
      </Txt>
    </Pressable>
  );
}
