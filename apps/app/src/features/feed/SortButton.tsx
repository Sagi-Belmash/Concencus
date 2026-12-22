import { FEED_SORTS, type FeedSort } from '@consensus/shared';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFeedStore } from '../../stores/feedStore';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';

const LABEL: Record<FeedSort, string> = { trending: 'Trending', new: 'New', top: 'Most voted' };

/** "Trending" beside "All debates". Opens the three ways to order the list. */
export function SortButton() {
  const [open, setOpen] = useState(false);
  const sort = useFeedStore((state) => state.sort);
  const pickSort = useFeedStore((state) => state.pickSort);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sort: ${LABEL[sort]}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        className="h-[30px] flex-row items-center rounded-[9px] border border-border px-[14px]"
      >
        <Txt size={12} tone="ink2">
          {LABEL[sort]}
        </Txt>
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title="Sort the feed">
        <View>
          {FEED_SORTS.map((option) => {
            const on = option === sort;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  pickSort(option);
                  setOpen(false);
                }}
                className={`mt-[10px] h-[38px] flex-row items-center rounded-[10px] border border-line px-4 ${on ? 'bg-raised' : 'bg-transparent'}`}
              >
                <Txt size={13} weight="normal" tone="ink">
                  {LABEL[option]}
                </Txt>
              </Pressable>
            );
          })}
        </View>
        <View className="mt-4 flex-row justify-end">
          <Button label="Close" variant="outline" size="lg" onPress={() => setOpen(false)} />
        </View>
      </Sheet>
    </>
  );
}
