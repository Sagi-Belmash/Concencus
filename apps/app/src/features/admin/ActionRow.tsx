import type { AdminAction } from '@consensus/shared';
import { Text, View } from 'react-native';
import { ACTION_LABEL } from './adminRules';

/** One line of the audit log. */
export function ActionRow({ action }: { action: AdminAction }) {
  return (
    <View className="gap-1 border-b border-border py-3">
      <Text className="text-sm text-fg">
        <Text className="font-semibold">{action.moderator.displayName}</Text> · {ACTION_LABEL[action.action]}{' '}
        {action.targetType} <Text className="text-muted">{action.targetId.slice(0, 8)}</Text>
      </Text>
      <Text className="text-sm text-muted" style={{ writingDirection: 'auto' }}>
        {action.reason}
      </Text>
      <Text className="text-xs text-muted">{new Date(action.createdAt).toLocaleString()}</Text>
    </View>
  );
}
