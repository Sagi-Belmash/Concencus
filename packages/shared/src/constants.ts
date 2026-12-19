export const SIDES = ['A', 'B'] as const;
export type Side = (typeof SIDES)[number];
export const otherSide = (side: Side): Side => (side === 'A' ? 'B' : 'A');

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Max debates a user may create per rolling day (§2.8). */
export const DAILY_DEBATE_LIMIT = 3;
/** Max one mind change per user per debate in this window (§2.4). */
export const MIND_CHANGE_COOLDOWN_MS = DAY_MS;
/** Title + description editable this long after creation (§2.9). */
export const EDIT_WINDOW_MS = 10 * MINUTE_MS;
/** depth 0 = argument, 1..3 = replies (§2.13). */
export const MAX_REPLY_DEPTH = 3;
/** pg_trgm similarity above which a debate counts as a duplicate (§2.8). */
export const SIMILARITY_THRESHOLD = 0.6;

export const END_OPTIONS = ['none', '1d', '3d', '7d', '30d'] as const;
export type EndOption = (typeof END_OPTIONS)[number];
export const END_OPTION_MS: Record<EndOption, number | null> = {
  none: null,
  '1d': DAY_MS,
  '3d': 3 * DAY_MS,
  '7d': 7 * DAY_MS,
  '30d': 30 * DAY_MS,
};

export const BADGES = ['open_mind', 'persuader', 'debate_starter'] as const;
export type Badge = (typeof BADGES)[number];
export const BADGE_THRESHOLDS = {
  openMind: 1, // users.minds_changed >= 1
  persuader: 5, // users.persuaded_count >= 5
  debateStarter: 50, // authored a debate with >= 50 votes
} as const;

/** Text length limits. The DB has matching CHECK constraints. */
export const LIMITS = {
  title: 120,
  description: 1000,
  sideLabel: 40,
  body: 2000,
  note: 280,
  username: 30,
  displayName: 60,
  bio: 300,
  reportReason: 500,
  tag: 24,
} as const;

export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;

/** Max hashtags per debate. */
export const MAX_TAGS_PER_DEBATE = 10;
/**
 * A normalised tag (lowercase, NFC, no `#`): 2–24 letters, digits, `_` or `-`,
 * starting with a letter or digit. Unicode letters allowed, so Hebrew works (§2.19).
 */
export const TAG_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N}_-]{1,23}$/u;
/** GET /tags: default and max page size. */
export const TAGS_DEFAULT_LIMIT = 10;
export const TAGS_MAX_LIMIT = 20;

export const IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type ImageContentType = (typeof IMAGE_CONTENT_TYPES)[number];
/** Max upload size. The presigned PUT signs content-length, so R2 refuses anything else. */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export const IDEMPOTENCY_HEADER = 'Idempotency-Key';
export const IDEMPOTENCY_TTL_S = 24 * 60 * 60;

export const PAGE_SIZE = 20;
export const POLL_INTERVAL_MS = 15_000;
export const COUNTS_THROTTLE_MS = 1_000;
export const HOT_SCORE_INTERVAL_MS = 5 * MINUTE_MS;
export const PURGE_AFTER_MS = 30 * DAY_MS;

export const DELETED_USER_LABEL = 'Deleted user';

export const DEBATE_STATUSES = ['open', 'closed', 'locked', 'removed'] as const;
export type DebateStatus = (typeof DEBATE_STATUSES)[number];

export const ARGUMENT_STATUSES = ['visible', 'hidden', 'deleted'] as const;
export type ArgumentStatus = (typeof ARGUMENT_STATUSES)[number];

export const IMAGE_STATUSES = ['pending', 'ok', 'hidden'] as const;
export type ImageStatus = (typeof IMAGE_STATUSES)[number];

export const USER_ROLES = ['user', 'moderator', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['active', 'suspended', 'deleted'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const FEED_SORTS = ['trending', 'new', 'top'] as const;
export type FeedSort = (typeof FEED_SORTS)[number];

export const ARGUMENT_SORTS = ['top', 'new', 'persuasive'] as const;
export type ArgumentSort = (typeof ARGUMENT_SORTS)[number];

export const REPORT_TARGET_TYPES = ['debate', 'argument', 'reply', 'user'] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_STATUSES = ['open', 'actioned', 'dismissed'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const MODERATION_ACTIONS = [
  'hide',
  'restore',
  'lock',
  'unlock',
  'suspend',
  'unsuspend',
  'dismiss',
] as const;
export type ModerationAction = (typeof MODERATION_ACTIONS)[number];

export const REACTION_KINDS = ['helpful'] as const;
export type ReactionKind = (typeof REACTION_KINDS)[number];

export const NOTIFICATION_TYPES = ['reply', 'persuaded', 'moderation'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
