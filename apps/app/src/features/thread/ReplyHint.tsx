import type { DebateDetail } from '@consensus/shared';
import { NoticeBar } from '../debate/NoticeBar';

/** Why there is no reply box here. Nothing when the reader can reply. */
export function ReplyHint({ debate }: { debate: DebateDetail }) {
  const text =
    debate.status === 'closed'
      ? 'This debate has ended. Replies are closed.'
      : debate.status !== 'open'
        ? 'Replies are turned off here.'
        : debate.myStance === null
          ? 'Pick a side on the debate page to reply.'
          : null;
  return text ? <NoticeBar icon="info">{text}</NoticeBar> : null;
}
