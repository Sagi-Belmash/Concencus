import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getDebate } from '../../../src/api/debates';
import { errorText } from '../../../src/api/errors';
import { qk } from '../../../src/api/queryKeys';
import { BackButton } from '../../../src/components/BackButton';
import { EditDebateForm } from '../../../src/features/create/EditDebateForm';
import { StateMessage } from '../../../src/features/feed/StateMessage';

export default function EditDebateScreen() {
  const { debateId } = useLocalSearchParams<{ debateId: string }>();
  const insets = useSafeAreaInsets();
  const debate = useQuery({ queryKey: qk.debate(debateId), queryFn: () => getDebate(debateId) });

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerClassName="w-full max-w-3xl self-center p-4 pb-16"
      contentContainerStyle={{ paddingTop: insets.top + 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ headerShown: false, title: 'Edit debate' }} />
      <View className="gap-2 pb-4">
        <BackButton fallback={`/d/${debateId}`} />
        <Text className="text-2xl font-bold text-fg">Edit debate</Text>
      </View>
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
