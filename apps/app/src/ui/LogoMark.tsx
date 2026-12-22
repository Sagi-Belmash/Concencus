import { View } from 'react-native';

/** The mark on native: two opposing shapes in the two side colours. */
export function LogoMark() {
  return (
    <View className="h-[18px] w-[18px]" accessible={false}>
      <View className="absolute start-0 top-0 h-[11px] w-[11px] rotate-45 rounded-[2px] bg-sideA" />
      <View className="absolute end-0 bottom-0 h-[11px] w-[11px] rotate-45 rounded-[2px] bg-sideB" />
    </View>
  );
}
