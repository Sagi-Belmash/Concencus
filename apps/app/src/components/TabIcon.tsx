import { View, type ColorValue } from 'react-native';

type Props = { name: 'feed' | 'new' | 'profile'; color: ColorValue };

/** Simple drawn icons until the designer ships an icon set. */
export function TabIcon({ name, color }: Props) {
  if (name === 'feed') {
    return (
      <View className="h-6 w-6 justify-center gap-1 px-0.5">
        {[0, 1, 2].map((i) => (
          <View key={i} className="h-0.5 rounded-full" style={{ backgroundColor: color }} />
        ))}
      </View>
    );
  }
  if (name === 'new') {
    return (
      <View className="h-6 w-6 items-center justify-center rounded-md border-2" style={{ borderColor: color }}>
        <View className="absolute h-0.5 w-3 rounded-full" style={{ backgroundColor: color }} />
        <View className="absolute h-3 w-0.5 rounded-full" style={{ backgroundColor: color }} />
      </View>
    );
  }
  return (
    <View className="h-6 w-6 items-center justify-end gap-0.5">
      <View className="h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: color }} />
      <View className="h-2.5 w-5 rounded-t-full border-2 border-b-0" style={{ borderColor: color }} />
    </View>
  );
}
