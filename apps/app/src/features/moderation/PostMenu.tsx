import type { ReactNode } from 'react';
import type { ReportTargetType, UserRef } from '@consensus/shared';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { errorText } from '../../api/errors';
import { useRequireAuth } from '../../auth';
import { useBlock } from '../../hooks/useBlock';
import { useMe } from '../../hooks/useMe';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';
import { webStyle } from '../../ui/webStyles';
import { MenuRow } from './MenuRow';
import { ReportSheet } from './ReportSheet';

type Props = {
  targetType: ReportTargetType;
  targetId: string;
  author: UserRef;
  /** Draws the button that opens the menu, for a page that wants its own. */
  trigger?: (open: () => void) => ReactNode;
  /** The card is not under the pointer (web): the trigger waits, transparent, the way the design's arguments do. */
  hide?: boolean;
};

// A finger cannot hover, so on a touch screen the trigger never hides.
const NO_HOVER = Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches;

const TITLE: Record<ReportTargetType, string> = { argument: 'This argument', reply: 'This reply', debate: 'This debate', user: 'This person' };

/** "Report" on any post, debate or user. It opens a small sheet: Report, and Block the author. */
export function PostMenu({ targetType, targetId, author, trigger, hide }: Props) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  // Hovered or focused from the keyboard, the trigger shows itself even when the card is not.
  const [near, setNear] = useState(false);
  const me = useMe();
  const block = useBlock();
  const requireAuth = useRequireAuth();

  const { id, username, displayName } = author;
  const canBlock = id !== null && username !== null && id !== me.data?.id;
  const alreadyBlocked = canBlock && !!me.data?.blockedUsers.some((b) => b.id === id);

  const showMenu = () => {
    // What went wrong last time is not news now.
    block.reset();
    setOpen(true);
  };
  const report = () => {
    setOpen(false);
    requireAuth(() => setReporting(true));
  };
  const toggleBlock = () => {
    if (id === null || username === null) return;
    // The sheet stays open until the server has answered, so a failure is seen here, where it happened.
    block.mutate({ user: { ...author, id, username }, blocked: !alreadyBlocked }, { onSuccess: () => setOpen(false) });
  };
  const blockAuthor = () => {
    // Signed out, the way in opens next: the sheet must not be left covering it.
    if (!requireAuth(toggleBlock)) setOpen(false);
  };

  // Only a mouse over a card hides it; a finger or the keyboard always sees the trigger.
  const hidden = Platform.OS === 'web' && !NO_HOVER && (hide ?? false) && !near;

  return (
    <>
      {trigger ? (
        trigger(showMenu)
      ) : (
        <Pressable
          onPress={showMenu}
          onHoverIn={() => setNear(true)}
          onHoverOut={() => setNear(false)}
          onFocus={() => setNear(true)}
          onBlur={() => setNear(false)}
          hitSlop={7}
          accessibilityRole="button"
          accessibilityLabel="Report or block"
          className="h-[30px] w-[26px] items-center justify-center rounded-[9px] border border-border bg-transparent hover:bg-raised"
          style={[webStyle({ transition: 'opacity 220ms ease' }), ...(hidden ? [{ opacity: 0 }] : [])]}
        >
          <Icon name="flag" size={14} className="text-ink3" />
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
              busy={block.isPending}
              onPress={blockAuthor}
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
