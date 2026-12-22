import { useRouter } from 'expo-router';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { isApiError } from '../../../src/api/client';
import { errorText } from '../../../src/api/errors';
import { ArgumentsSection } from '../../../src/features/debate/ArgumentsSection';
import { DebateHead } from '../../../src/features/debate/DebateHead';
import { DebateHeadCard } from '../../../src/features/debate/DebateHeadCard';
import { MostPersuasive } from '../../../src/features/debate/MostPersuasive';
import { NoticeBar } from '../../../src/features/debate/NoticeBar';
import { ResultBlock } from '../../../src/features/debate/ResultBlock';
import { VoteBlock } from '../../../src/features/debate/VoteBlock';
import { useDebate } from '../../../src/hooks/useDebate';
import { BackLink } from '../../../src/ui/BackLink';
import { EmptyState } from '../../../src/ui/EmptyState';
import { Loading } from '../../../src/ui/Feedback';
import { Page } from '../../../src/ui/Page';

/** A debate: the question, the two answers to hold, and the arguments each way. */
export default function DebateScreen() {
  const router = useRouter();
  const { debateId } = useLocalSearchParams<{ debateId: string }>();
  const { data: debate, isPending, isError, error } = useDebate(debateId ?? '');

  if (isPending) return <Loading />;
  if (isError) {
    const missing = isApiError(error) && (error.code === 'NOT_FOUND' || error.code === 'VALIDATION');
    return (
      <Page width="debate">
        <BackLink label="Back to feed" />
        <EmptyState
          title={missing ? "We couldn't find that debate" : 'Something went wrong'}
          body={missing ? 'It may have been removed, or the link is wrong.' : errorText(error)}
          actionLabel="Go to the feed"
          onAction={() => router.replace('/')}
        />
      </Page>
    );
  }

  const open = debate.status === 'open';
  const closed = debate.status === 'closed';
  const notice = closed
    ? 'This debate is closed. Nothing can be voted on, posted or credited any more.'
    : debate.status === 'locked'
      ? 'This debate was locked by a moderator. It is read-only.'
      : debate.status === 'removed'
        ? 'This debate was removed.'
        : null;

  return (
    // A finished debate is one of the app's 1140px pages; an open one keeps the 980px debate measure.
    <Page width={closed ? 'page' : 'debate'}>
      <DebateHead debate={debate} />
      <View className="mb-3">
        <BackLink label="Back to feed" />
      </View>
      <DebateHeadCard debate={debate}>
        {open ? (
          <VoteBlock debate={debate} />
        ) : (
          <>
            <ResultBlock debate={debate} />
            {closed && debate.result ? <MostPersuasive debate={debate} /> : null}
          </>
        )}
      </DebateHeadCard>
      {notice ? <NoticeBar icon={closed ? 'lock' : 'info'}>{notice}</NoticeBar> : null}
      <ArgumentsSection debate={debate} />
    </Page>
  );
}
