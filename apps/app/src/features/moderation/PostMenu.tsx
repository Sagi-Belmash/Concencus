import type { ReactNode } from 'react';
import type { ReportTargetType, UserRef } from '@consensus/shared';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { errorText } from '../../api/errors';
import { useRequireAuth } from '../../auth';
import { useBlock } from '../../hooks/useBlock';
import { useMe } from '../../hooks/useMe';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';
import { ReportSheet } from './ReportSheet';

type Props = {
  targetType: ReportTargetType;
  targetId: string;
  author: UserRef;
  /** Draws the button that opens the menu, for a page that wants its own. */
  trigger?: (open: () => void) => ReactNode;
};

const TITLE: Record<ReportTargetType, string> = { argument: 'This argument', reply: 'This reply', debate: 'This debate', user: 'This person' };

/** "Report" on any post, debate or user. It opens a small sheet: Report, and Block the author. */
export function PostMenu({ targetType, targetId, author, trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const me = useMe();
  const block = useBlock();
  const requireAuth = useRequireAuth();

  const { id, username, displayName } = author;
  const canBlock = id !== null && username !== null && id !== me.data?.id;
  const alreadyBlocked = canBlock && !!me.data?.blockedUsers.some((b) => b.id === id);

  const showMenu = () => setOpen(true);
  const report = () => {
    setOpen(false);
    requireAuth(() => setReporting(true));
  };
  const toggleBlock = () => {
    if (id === null || username === null) return;
    block.mutate({ user: { ...author, id, username }, blocked: !alreadyBlocked }, { onSuccess: () => setOpen(false) });
  };

  return (
    <>
      {trigger ? (
        trigger(showMenu)
      ) : (
        <Pressable
          onPress={showMenu}
          accessibilityRole="button"
          accessibilityLabel="Report or block"
          className="h-[30px] w-[38px] items-center justify-center rounded-[9px] border border-border bg-transparent"
        >
          <Icon name="flag" size={14} className="text-ink2" />
        </Pressable>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={TITLE[targetType]}>
        <View className="mt-2">
          <MenuRow icon="flag" label="Report" onPress={report} />
          {canBlock ? (
            <MenuRow
              icon={alreadyBlocked ? 'check' : 'close'}
              label={alreadyBlocked ? `Unblock ${displayName}` : `Block ${displayName}`}
              danger={!alreadyBlocked}
              onPress={() => {
                if (requireAuth(toggleBlock)) setOpen(false);
              }}
            />
          ) : null}
          {block.isError ? (
            <Txt size={12} tone="danger" className="mt-2">
              {errorText(block.error)}
            </Txt>
          ) : null}
        </View>
      </Sheet>
      <ReportSheet open={reporting} onClose={() => setReporting(false)} targetType={targetType} targetId={targetId} />
    </>
  );
}

function MenuRow({
  icon,
  label,
  danger = false,
  onPress,
}: {
  icon: 'flag' | 'check' | 'close';
  label: string;
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="h-[38px] flex-row items-center gap-[10px] rounded-[9px] px-3">
      <Icon name={icon} size={15} className={danger ? 'text-danger' : 'text-ink2'} />
      <Txt size={13} tone={danger ? 'danger' : 'ink'} auto>
        {label}
      </Txt>
    </Pressable>
  );
}
