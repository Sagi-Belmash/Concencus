import { Image, Text, View } from 'react-native';

type Props = { name: string; url: string | null; size?: number };

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
}

export function Avatar({ name, url, size = 64 }: Props) {
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (url) return <Image source={{ uri: url }} style={box} accessibilityLabel={name} />;
  return (
    <View className="items-center justify-center bg-primary" style={box}>
      <Text className="font-bold text-onPrimary" style={{ fontSize: size * 0.38 }}>
        {initials(name)}
      </Text>
    </View>
  );
}
