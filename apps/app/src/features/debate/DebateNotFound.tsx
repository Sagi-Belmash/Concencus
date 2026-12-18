import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { BackButton } from '../../components/BackButton';
import { ActionButton } from './ActionButton';

type Props = { message: string; notFound: boolean };

export function DebateNotFound({ message, notFound }: Props) {
  return (
    <View className="w-full max-w-5xl flex-1 gap-6 self-center p-4">
      <BackButton />
      <View className="items-center gap-3 rounded-2xl border border-border bg-bg p-8">
        <Text className="text-center text-xl font-bold text-fg">
          {notFound ? "We couldn't find that debate" : 'Something went wrong'}
        </Text>
        <Text className="text-center text-base text-muted">
          {notFound ? 'It may have been removed, or the link is wrong.' : message}
        </Text>
        <ActionButton label="Go to feed" onPress={() => router.replace('/')} className="mt-2" />
      </View>
    </View>
  );
}
