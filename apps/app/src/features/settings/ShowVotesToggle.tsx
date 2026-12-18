import { Switch, Text, View } from 'react-native';
import { errorText } from '../../api/errors';
import { useUpdateMe } from '../../hooks/useUpdateMe';

export function ShowVotesToggle({ value }: { value: boolean }) {
  const update = useUpdateMe();
  return (
    <View className="gap-1">
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="font-medium text-fg">Show my votes on my profile</Text>
          <Text className="text-sm text-muted">Off by default. Totals are always public; your side never is unless you turn this on.</Text>
        </View>
        <Switch value={value} onValueChange={(showVotes) => update.mutate({ showVotes })} />
      </View>
      {update.isError ? <Text className="text-sm text-danger">{errorText(update.error)}</Text> : null}
    </View>
  );
}
