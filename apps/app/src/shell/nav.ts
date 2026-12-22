import type { IconName } from '../ui/Icon';

/** The row of the section menu that is the one you are on. */
export type NavKey =
  | 'your-feed'
  | 'trending'
  | 'new'
  | `cat:${string}`
  | 'your-profile'
  | 'settings'
  | 'moderation'
  | 'browse-discussions'
  | 'sign-in';

/** One row of the section menu. */
export interface NavItem {
  key: NavKey;
  label: string;
  icon?: IconName;
  /** A way out rather than a place: dimmer text, never marked as current. */
  dim?: boolean;
  go: () => void;
}
