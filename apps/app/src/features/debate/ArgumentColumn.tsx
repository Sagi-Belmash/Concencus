import type { Argument, ArgumentSort, DebateDetail, Side } from '@consensus/shared';
import { useEffect, useState } from 'react';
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
  const listed = list.data?.pages.flatMap((p) => p.items) ?? [];
  // The viewer's fresh posts score ~0 under "top", so pin them first or they look lost.
  const [fresh, setFresh] = useState<{ post: Argument; at: number }[]>([]);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  // A full refetch (no further pages) that no longer has the post means the server dropped it, e.g. moderation.
  const pinned = fresh
    .map((f) => ({ ...f, listed: listed.find((x) => x.id === f.post.id) }))
    .filter((f) => f.listed || list.hasNextPage || list.dataUpdatedAt <= f.at)
    .map((f) => f.listed ?? f.post);
  const pinnedIds = new Set(pinned.map((p) => p.id));
  const items = [...pinned, ...listed.filter((p) => !pinnedIds.has(p.id))];

  useEffect(() => {
    if (!highlightId) return;
    const t = setTimeout(() => setHighlightId(null), 2500);
    return () => clearTimeout(t);
  }, [highlightId]);

  const post = async (body: string, imageKey?: string) => {
    const created = await create.mutateAsync({ body, imageKey });
    setFresh((prev) => [{ post: created, at: Date.now() }, ...prev]);
    setHighlightId(created.id);
  };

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
        <Composer placeholder={`Argue for ${label}…`} side={side} onSubmit={post} />
      )}
      {list.isPending && <ActivityIndicator className="text-muted" />}
      {list.isError && <Text className="text-sm text-danger">{errorText(list.error)}</Text>}
      {list.isSuccess && items.length === 0 && (
        <Text className="py-6 text-center text-muted" style={{ writingDirection: 'auto' }}>
          No arguments yet. Be the first to argue for {label}.
        </Text>
      )}
      {items.map((p) => (
        <View key={p.id} className={`rounded-2xl ${p.id === highlightId ? 'border-2 border-primary' : ''}`}>
          <ArgumentCard post={p} debate={debate} showSideBadge={false} />
        </View>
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
