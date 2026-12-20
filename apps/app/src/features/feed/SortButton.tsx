import { FEED_SORTS, type FeedSort } from '@consensus/shared';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFeedStore } from '../../stores/feedStore';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';

const LABEL: Record<FeedSort, string> = { trending: 'Trending', new: 'Newest first', top: 'Most voted' };
const SHORT: Record<FeedSort, string> = { trending: 'Trending', new: 'New', top: 'Top' };

/** "Trending ⌄" beside "All debates". Opens the three ways to order the list. */
export function SortButton() {
  const [open, setOpen] = useState(false);
  const sort = useFeedStore((state) => state.sort);
  const setSort = useFeedStore((state) => state.setSort);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sort: ${LABEL[sort]}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        className="h-[30px] flex-row items-center gap-[6px] rounded-[8px] border border-border px-[10px]"
      >
        <Txt size={12} tone="ink2">
          {SHORT[sort]}
        </Txt>
        <Icon name="chevronDown" size={14} className="text-ink2" />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title="Sort by">
        <View className="mt-2">
          {FEED_SORTS.map((option) => {
            const on = option === sort;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  setSort(option);
                  setOpen(false);
                }}
                className={`h-[38px] flex-row items-center gap-2 rounded-[9px] px-3 ${on ? 'bg-raised' : 'bg-transparent'}`}
              >
                <Txt size={13} weight={on ? 'medium' : 'normal'} tone="ink">
                  {LABEL[option]}
                </Txt>
                {on ? <Icon name="check" size={15} className="ms-auto text-ink" /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}
