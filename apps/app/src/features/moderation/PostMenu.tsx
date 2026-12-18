import type { ReportTargetType, UserRef } from '@consensus/shared';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { errorText } from '../../api/errors';
import { useRequireAuth } from '../../auth';
import { useBlock } from '../../hooks/useBlock';
import { useMe } from '../../hooks/useMe';
import { ReportSheet } from './ReportSheet';

type Props = { targetType: ReportTargetType; targetId: string; author: UserRef };

/** "⋯" menu for any post, debate or user: Report, and Block the author. */
export function PostMenu({ targetType, targetId, author }: Props) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const me = useMe();
  const block = useBlock();
  const requireAuth = useRequireAuth();

  const { id, username, displayName } = author;
  const canBlock = id !== null && username !== null && id !== me.data?.id;
  const alreadyBlocked = canBlock && !!me.data?.blockedUsers.some((b) => b.id === id);

  const toggleBlock = () => {
    if (id === null || username === null) return;
    block.mutate(
      { user: { ...author, id, username }, blocked: !alreadyBlocked },
      { onSuccess: () => setOpen(false) },
    );
  };

  const item = 'px-4 py-3 active:bg-surface';
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="More actions"
        hitSlop={8}
        className="rounded-full px-2 py-1 active:bg-surface"
      >
        <Text className="text-lg leading-5 text-muted">⋯</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 items-center justify-center bg-fg/40 p-6" onPress={() => setOpen(false)}>
          <View className="w-full max-w-xs overflow-hidden rounded-2xl bg-bg">
            <Pressable
              className={item}
              onPress={() => {
                setOpen(false);
                requireAuth(() => setReporting(true));
              }}
            >
              <Text className="text-fg">Report</Text>
            </Pressable>
            {canBlock ? (
              <Pressable className={`${item} border-t border-border`} onPress={() => requireAuth(toggleBlock) || setOpen(false)} disabled={block.isPending}>
                <Text className={alreadyBlocked ? 'text-fg' : 'text-danger'} style={{ writingDirection: 'auto' }}>
                  {alreadyBlocked ? `Unblock ${displayName}` : `Block ${displayName}`}
                </Text>
              </Pressable>
            ) : null}
            {block.isError ? <Text className="px-4 pb-3 text-sm text-danger">{errorText(block.error)}</Text> : null}
            <Pressable className={`${item} border-t border-border`} onPress={() => setOpen(false)}>
              <Text className="text-muted">Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
      <ReportSheet
        visible={reporting}
        onClose={() => setReporting(false)}
        targetType={targetType}
        targetId={targetId}
      />
    </>
  );
}
