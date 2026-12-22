import type { Argument, ArgumentSort, DebateDetail, Side } from '@consensus/shared';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { errorText } from '../../api/errors';
import { useArguments } from '../../hooks/useArguments';
import { useCreatePost } from '../../hooks/useCreatePost';
import { Button } from '../../ui/Button';
import { Skeleton } from '../../ui/Feedback';
import { SideTag } from '../../ui/Tags';
import { Txt } from '../../ui/Txt';
import { countLabel } from '../../lib/format';
import { ArgumentCard } from './ArgumentCard';
import { Composer } from './Composer';

type Props = { debate: DebateDetail; side: Side; sort: ArgumentSort };

/** How long a post the reader just wrote keeps its outline, so it can be found under "top". */
const HIGHLIGHT_MS = 2500;

/** One side's arguments, newest pinned first, with the box to add one when the reader is on this side. */
export function ArgumentColumn({ debate, side, sort }: Props) {
  const list = useArguments(debate.id, side, sort);
  const create = useCreatePost(debate.id);
  const label = side === 'A' ? debate.sideALabel : debate.sideBLabel;
  const canPost = debate.status === 'open' && debate.myStance === side;
  const listed = list.data?.pages.flatMap((p) => p.items) ?? [];
  // Under "top" the viewer's fresh posts score ~0, so pin them first or they look lost.
  const [fresh, setFresh] = useState<{ post: Argument; at: number }[]>([]);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  // The "@author " a "Reply" button on a card with no replies dropped into the composer.
  const [mention, setMention] = useState<{ text: string; at: number } | null>(null);
  // A full refetch (no further pages) that no longer has the post means the server dropped it, e.g. moderation.
  const pinSource = sort === 'top' ? fresh : [];
  const pinned = pinSource
    .map((f) => ({ ...f, listed: listed.find((x) => x.id === f.post.id) }))
    .filter((f) => f.listed || list.hasNextPage || list.dataUpdatedAt <= f.at)
    .map((f) => f.listed ?? f.post);
  const pinnedIds = new Set(pinned.map((p) => p.id));
  const items = [...pinned, ...listed.filter((p) => !pinnedIds.has(p.id))];

  useEffect(() => {
    if (!highlightId) return;
    const t = setTimeout(() => setHighlightId(null), HIGHLIGHT_MS);
    return () => clearTimeout(t);
  }, [highlightId]);

  const post = async (body: string, imageKey?: string) => {
    const created = await create.mutateAsync({ body, imageKey });
    setFresh((prev) => [{ post: created, at: Date.now() }, ...prev]);
    setHighlightId(created.id);
  };

  // The prototype answers a lone card's Reply by filling the reader's own composer with "@author ".
  const openReply = (name: string) => setMention({ text: `@${name} `, at: Date.now() });

  return (
    <View className="min-w-0 flex-1 flex-col gap-3">
      <View className="flex-row items-center gap-[9px] pb-0.5">
        <SideTag side={side} label={label} />
        <Txt size={12} tone="ink3" className="tabular-nums">
          {countLabel(debate.counts.argumentCount, 'argument', 'arguments')}
          {list.hasNextPage ? '+' : ''}
        </Txt>
      </View>
      {canPost ? (
        <Composer
          key={mention ? `mention-${mention.at}` : 'plain'}
          initialBody={mention?.text}
          autoFocus={!!mention}
          placeholder={`Make the case for ${label}`}
          label={`Your argument for ${label}`}
          postedAs={label}
          submitLabel="Post argument"
          onSubmit={post}
        />
      ) : null}
      {list.isPending ? (
        <View className="flex-col gap-3">
          <Skeleton className="h-[132px] rounded-[14px]" />
          <Skeleton className="h-[132px] rounded-[14px]" />
        </View>
      ) : null}
      {list.isError ? (
        <Txt size={13} tone="danger" auto>
          {errorText(list.error)}
        </Txt>
      ) : null}
      {list.isSuccess && items.length === 0 ? (
        <Txt size={13} tone="ink3" auto className="py-6 text-center leading-5">
          {canPost ? `No arguments yet. Be the first to argue for ${label}.` : 'No arguments yet.'}
        </Txt>
      ) : null}
      {items.map((p) => (
        <View key={p.id} className={p.id === highlightId ? 'rounded-[14px] shadow-vote' : ''}>
          <ArgumentCard post={p} debate={debate} onReplyToAuthor={canPost ? openReply : undefined} />
        </View>
      ))}
      {list.hasNextPage ? (
        <Button label="Load more" variant="ghost" size="sm" busy={list.isFetchingNextPage} onPress={() => void list.fetchNextPage()} />
      ) : null}
    </View>
  );
}
