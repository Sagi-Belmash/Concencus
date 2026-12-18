import { View } from 'react-native';
import { useCategories } from '../../hooks/useCategories';
import { useFeedStore } from '../../stores/feedStore';
import { CategoryChips } from './CategoryChips';
import { SortTabs } from './SortTabs';

export function FeedHeader() {
  const { sort, category, setSort, setCategory } = useFeedStore();
  const categories = useCategories();
  return (
    <View className="gap-3 pb-3">
      <SortTabs value={sort} onChange={setSort} />
      <CategoryChips categories={categories.data ?? []} value={category} onChange={setCategory} />
    </View>
  );
}
