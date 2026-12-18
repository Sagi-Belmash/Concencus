import { Text, View } from 'react-native';
import { TagChip } from '../../components/TagChip';
import { useCategories } from '../../hooks/useCategories';
import { useFeedStore } from '../../stores/feedStore';
import { CategoryChips } from './CategoryChips';
import { SortTabs } from './SortTabs';

export function FeedHeader() {
  const { sort, category, tag, setSort, setCategory, setTag } = useFeedStore();
  const categories = useCategories();
  return (
    <View className="gap-3 pb-3">
      <SortTabs value={sort} onChange={setSort} />
      <CategoryChips categories={categories.data ?? []} value={category} onChange={setCategory} />
      {tag ? (
        <View className="flex-row items-center gap-2">
          <Text className="text-sm text-muted">Tagged</Text>
          <TagChip tag={tag} size="md" onRemove={() => setTag(null)} />
        </View>
      ) : null}
    </View>
  );
}
