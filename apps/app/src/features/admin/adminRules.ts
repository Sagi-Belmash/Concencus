import type { ModerationAction, ReportTargetType } from '@consensus/shared';

/**
 * Buttons a moderator can press for a target in its current state. Mirrors the API's rules
 * (services/adminActions.ts), so a button never leads to a "cannot do that" error.
 */
export function actionsFor(targetType: ReportTargetType, targetStatus: string): ModerationAction[] {
  switch (targetType) {
    case 'debate':
      if (targetStatus === 'removed') return ['restore'];
      // A locked debate must be unlocked before hiding: 'removed' does not remember 'locked'.
      if (targetStatus === 'locked') return ['unlock'];
      if (targetStatus === 'open') return ['lock', 'hide'];
      if (targetStatus === 'closed') return ['hide'];
      return [];
    case 'argument':
    case 'reply':
      if (targetStatus === 'visible') return ['hide'];
      if (targetStatus === 'hidden') return ['restore'];
      return [];
    case 'user':
      if (targetStatus === 'active') return ['suspend'];
      if (targetStatus === 'suspended') return ['unsuspend'];
      return [];
  }
}

export const ACTION_LABEL: Record<ModerationAction, string> = {
  hide: 'Hide',
  restore: 'Restore',
  lock: 'Lock',
  unlock: 'Unlock',
  suspend: 'Suspend',
  unsuspend: 'Unsuspend',
  dismiss: 'Dismiss',
};

/** Destructive buttons get the danger color. */
export const isDestructive = (a: ModerationAction) => a === 'hide' || a === 'lock' || a === 'suspend';
