import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import Head from 'expo-router/head';
import { errorText } from '../../../../src/api/errors';
import { getDebate } from '../../../../src/api/debates';
import { qk } from '../../../../src/api/queryKeys';
import { EditDebateForm } from '../../../../src/features/create/EditDebateForm';
import { BackLink } from '../../../../src/ui/BackLink';
import { EmptyState } from '../../../../src/ui/EmptyState';
import { Loading } from '../../../../src/ui/Feedback';
import { Page } from '../../../../src/ui/Page';
import { Txt } from '../../../../src/ui/Txt';

export default function EditDebateScreen() {
  const router = useRouter();
  const { debateId } = useLocalSearchParams<{ debateId: string }>();
  const debate = useQuery({ queryKey: qk.debate(debateId), queryFn: () => getDebate(debateId) });

  const heading = (
    <>
      <Head>
        <title>Edit debate · Consensus</title>
      </Head>
      <View className="mb-3">
        <BackLink label="Back to the debate" fallback={`/d/${debateId}`} />
      </View>
      <Txt size={24} weight="semibold" tone="ink" auto className="mb-5 tracking-[-0.02em]">
        Edit debate
      </Txt>
    </>
  );

  if (debate.isPending) return <Loading />;
  if (debate.isError) {
    return (
      <Page width="form">
        {heading}
        <EmptyState title="Couldn't load this debate" body={errorText(debate.error)} actionLabel="Go to the feed" onAction={() => router.replace('/')} />
      </Page>
    );
  }
  if (!debate.data.isMine) {
    return (
      <Page width="form">
        {heading}
        <EmptyState title="Only the author can edit this debate" actionLabel="Back to the debate" onAction={() => router.replace(`/d/${debateId}`)} />
      </Page>
    );
  }
  return (
    <Page width="form">
      {heading}
      <View className="mx-auto w-full max-w-[720px]">
        <EditDebateForm debate={debate.data} />
      </View>
    </Page>
  );
}
