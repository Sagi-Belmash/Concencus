import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isApiError } from '../../src/api/client';
import { errorText } from '../../src/api/errors';
import { ArgumentsSection } from '../../src/features/debate/ArgumentsSection';
import { DebateHead } from '../../src/features/debate/DebateHead';
import { DebateHeader } from '../../src/features/debate/DebateHeader';
import { DebateNotFound } from '../../src/features/debate/DebateNotFound';
import { HeroRow } from '../../src/features/debate/HeroRow';
import { MindChangeToast } from '../../src/features/debate/MindChangeToast';
import { ResultCard } from '../../src/features/debate/ResultCard';
import { VotePanel } from '../../src/features/debate/VotePanel';
import { useDebate } from '../../src/hooks/useDebate';

export default function DebateScreen() {
  const { debateId } = useLocalSearchParams<{ debateId: string }>();
  const insets = useSafeAreaInsets();
  const { data: debate, isPending, isError, error } = useDebate(debateId ?? '');

  if (isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator className="text-muted" />
      </View>
    );
  }
  if (isError) {
    return (
      <View className="flex-1 bg-surface" style={{ paddingTop: insets.top }}>
        <DebateNotFound
          notFound={isApiError(error) && (error.code === 'NOT_FOUND' || error.code === 'VALIDATION')}
          message={errorText(error)}
        />
      </View>
    );
  }

  const readOnlyNotice =
    debate.status === 'locked'
      ? 'This debate was locked by a moderator. It is read-only.'
      : debate.status === 'removed'
        ? 'This debate was removed.'
        : null;

  return (
    <View className="flex-1 bg-surface">
      <DebateHead debate={debate} />
      <ScrollView className="flex-1" contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 32 }}>
        <View className="w-full max-w-5xl gap-5 self-center p-4">
          <DebateHeader debate={debate} />
          <HeroRow debate={debate} />
          {debate.status === 'open' && <VotePanel debate={debate} />}
          {readOnlyNotice && (
            <Text className="rounded-xl border border-border bg-bg p-3 text-sm text-muted">{readOnlyNotice}</Text>
          )}
          {debate.status === 'closed' && debate.result && <ResultCard debate={debate} result={debate.result} />}
          <ArgumentsSection debate={debate} />
        </View>
      </ScrollView>
      <MindChangeToast debateId={debate.id} />
    </View>
  );
}
