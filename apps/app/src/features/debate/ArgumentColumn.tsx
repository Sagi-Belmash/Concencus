import type { ArgumentSort, DebateDetail, Side } from '@consensus/shared';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { errorText } from '../../api/errors';
import { useArguments } from '../../hooks/useArguments';
import { useCreatePost } from '../../hooks/useCreatePost';
import { ActionButton } from './ActionButton';
import { ArgumentCard } from './ArgumentCard';
import { Composer } from './Composer';
import { SortTabs } from './SortTabs';

type Props = { debate: DebateDetail; side: Side; showTitle: boolean };

export function ArgumentColumn({ debate, side, showTitle }: Props) {
  const [sort, setSort] = useState<ArgumentSort>('top');
  const list = useArguments(debate.id, side, sort);
  const create = useCreatePost(debate.id);
  const label = side === 'A' ? debate.sideALabel : debate.sideBLabel;
  const canPost = debate.status === 'open' && debate.myStance === side;
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <View className="flex-1 gap-3">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        {showTitle && (
          <Text
            className={`text-lg font-bold ${side === 'A' ? 'text-sideA' : 'text-sideB'}`}
            style={{ writingDirection: 'auto' }}
          >
            {label}
          </Text>
        )}
        <SortTabs value={sort} onChange={setSort} />
      </View>
      {canPost && (
        <Composer
          placeholder={`Argue for ${label}…`}
          onSubmit={(body, imageKey) => create.mutateAsync({ body, imageKey })}
        />
      )}
      {list.isPending && <ActivityIndicator className="text-muted" />}
      {list.isError && <Text className="text-sm text-danger">{errorText(list.error)}</Text>}
      {list.isSuccess && items.length === 0 && (
        <Text className="py-6 text-center text-muted">No arguments for this side yet.</Text>
      )}
      {items.map((post) => (
        <ArgumentCard key={post.id} post={post} debate={debate} />
      ))}
      {list.hasNextPage && (
        <ActionButton
          label="Load more"
          variant="ghost"
          onPress={() => void list.fetchNextPage()}
          loading={list.isFetchingNextPage}
        />
      )}
    </View>
  );
}
