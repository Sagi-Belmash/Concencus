import { View } from 'react-native';

type Props = { name: 'feed' | 'new' | 'profile'; focused: boolean };

/** Simple drawn icons until the designer ships an icon set. */
export function TabIcon({ name, focused }: Props) {
  const fill = focused ? 'bg-primary' : 'bg-muted';
  const stroke = focused ? 'border-primary' : 'border-muted';
  if (name === 'feed') {
    return (
      <View className="h-6 w-6 justify-center gap-1 px-0.5">
        {[0, 1, 2].map((i) => (
          <View key={i} className={`h-0.5 rounded-full ${fill}`} />
        ))}
      </View>
    );
  }
  if (name === 'new') {
    return (
      <View className={`h-6 w-6 items-center justify-center rounded-md border-2 ${stroke}`}>
        <View className={`absolute h-0.5 w-3 rounded-full ${fill}`} />
        <View className={`absolute h-3 w-0.5 rounded-full ${fill}`} />
      </View>
    );
  }
  return (
    <View className="h-6 w-6 items-center justify-end gap-0.5">
      <View className={`h-2.5 w-2.5 rounded-full border-2 ${stroke}`} />
      <View className={`h-2.5 w-5 rounded-t-full border-2 border-b-0 ${stroke}`} />
    </View>
  );
}
