import { useMutation } from '@tanstack/react-query';
import { Pressable, Text, View } from 'react-native';
import { errorText } from '../../api/errors';
import { exportMe } from '../../api/users';
import { saveJson } from './saveJson';

export function ExportDataButton() {
  const exp = useMutation({
    mutationFn: async () => saveJson(`consensus-export-${new Date().toISOString().slice(0, 10)}.json`, await exportMe()),
  });
  return (
    <View className="gap-1">
      <Pressable
        onPress={() => exp.mutate()}
        disabled={exp.isPending}
        className="self-start rounded-full border border-border px-4 py-2"
      >
        <Text className="font-semibold text-fg">{exp.isPending ? 'Preparing…' : 'Export my data (JSON)'}</Text>
      </Pressable>
      {exp.isError ? <Text className="text-sm text-danger">{errorText(exp.error)}</Text> : null}
    </View>
  );
}
