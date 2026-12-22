import type { DebateSummary, Side } from '@consensus/shared';
import { View } from 'react-native';
import { DebateRow } from '../feed/DebateRow';
import type { FeedConfirm } from '../feed/useFeedVote';
import { SearchFeaturedRow } from './SearchFeaturedRow';

type Props = {
  results: DebateSummary[];
  /** The feed's featured debate shows rebuilt, at the size of the rows around it. */
  featuredId: string | null;
  /** The viewer's side by debate id, from their own votes. */
  stances: Record<string, Side>;
  /** Opening a hashtag on a row narrows the feed to it. */
  onTagPress: (tag: string) => void;
  /** The row asks the screen's one confirm sheet instead of keeping its own. */
  askVote: (confirm: FeedConfirm | null) => void;
};

/** The results, one list with the feed's own debate cards, 12px apart. */
export function SearchResults({ results, featuredId, stances, onTagPress, askVote }: Props) {
  return (
    <View className="flex-col gap-3">
      {results.map((debate) =>
        debate.id === featuredId ? (
          <SearchFeaturedRow key={debate.id} debate={debate} />
        ) : (
          <DebateRow
            key={debate.id}
            debate={debate}
            stance={stances[debate.id] ?? null}
            onTagPress={onTagPress}
            askVote={askVote}
          />
        ),
      )}
    </View>
  );
}
