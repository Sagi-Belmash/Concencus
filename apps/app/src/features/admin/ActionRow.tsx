import type { AdminAction } from '@consensus/shared';
import { View } from 'react-native';
import { Meta } from '../../ui/Meta';
import { Txt } from '../../ui/Txt';
import { ACTION_LABEL } from './adminRules';

/** One line of the audit log. */
export function ActionRow({ action }: { action: AdminAction }) {
  return (
    <View className="flex-col gap-1.5 border-t border-line py-4 first:border-t-0 first:pt-1">
      <Txt size={14} tone="ink" auto className="leading-5">
        <Txt size={14} weight="semibold" tone="ink">
          {action.moderator.displayName}
        </Txt>{' '}
        · {ACTION_LABEL[action.action]} {action.targetType}{' '}
        <Txt size={14} tone="ink3" className="tabular-nums">
          {action.targetId.slice(0, 8)}
        </Txt>
      </Txt>
      <Txt size={13} tone="ink2" auto className="leading-5">
        {action.reason}
      </Txt>
      <Meta items={[new Date(action.createdAt).toLocaleString()]} />
    </View>
  );
}
