import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';
import { getDebate } from '../../../src/api/debates';
import { errorText } from '../../../src/api/errors';
import { qk } from '../../../src/api/queryKeys';
import { EditDebateForm } from '../../../src/features/create/EditDebateForm';
import { StateMessage } from '../../../src/features/feed/StateMessage';

export default function EditDebateScreen() {
  const { debateId } = useLocalSearchParams<{ debateId: string }>();
  const debate = useQuery({ queryKey: qk.debate(debateId), queryFn: () => getDebate(debateId) });

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="w-full max-w-3xl self-center p-4 pb-16" keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ headerShown: true, title: 'Edit debate' }} />
      {debate.isPending ? (
        <StateMessage loading />
      ) : debate.isError ? (
        <StateMessage title="Couldn't load this debate" body={errorText(debate.error)} />
      ) : !debate.data.isMine ? (
        <StateMessage title="Only the author can edit this debate" />
      ) : (
        <EditDebateForm debate={debate.data} />
      )}
    </ScrollView>
  );
}
