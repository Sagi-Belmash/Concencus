import { z } from 'zod';
import {
  BADGES,
  LIMITS,
  USERNAME_PATTERN,
  USER_ROLES,
  USER_STATUSES,
} from '../constants';
import { idSchema, sideSchema, timestampSchema } from './common';

export const badgeSchema = z.enum(BADGES);
export const userRoleSchema = z.enum(USER_ROLES);
export const userStatusSchema = z.enum(USER_STATUSES);

/**
 * Author shown on debates, arguments and replies.
 * Deleted account → id null, username null, displayName "Deleted user", avatarUrl null.
 */
export const userRefSchema = z.object({
  id: idSchema.nullable(),
  username: z.string().nullable(),
  displayName: z.string(),
  avatarUrl: z.url().nullable(),
});
export type UserRef = z.infer<typeof userRefSchema>;

export const userStatsSchema = z.object({
  debatesStarted: z.number().int().nonnegative(),
  argumentsPosted: z.number().int().nonnegative(),
  /** Mind changes credited to this user's posts (users.persuaded_count). */
  persuadedCount: z.number().int().nonnegative(),
  /** Times this user changed their mind (users.minds_changed). */
  mindsChanged: z.number().int().nonnegative(),
});
export type UserStats = z.infer<typeof userStatsSchema>;

/** One entry in a profile's vote list (only when showVotes = true, or it's /me). */
export const profileVoteSchema = z.object({
  debateId: idSchema,
  debateTitle: z.string(),
  side: sideSchema,
  sideLabel: z.string(),
});
export type ProfileVote = z.infer<typeof profileVoteSchema>;

/** A blocked user is never a deleted ref, so id and username are present. */
export const blockedUserSchema = userRefSchema.extend({ id: idSchema, username: z.string() });
export type BlockedUser = z.infer<typeof blockedUserSchema>;

/** GET /users/:username */
export const publicProfileSchema = z.object({
  id: idSchema,
  username: z.string(),
  displayName: z.string(),
  avatarUrl: z.url().nullable(),
  bio: z.string().nullable(),
  createdAt: timestampSchema,
  stats: userStatsSchema,
  badges: z.array(badgeSchema),
  /** null when the user has show_votes = false. */
  votes: z.array(profileVoteSchema).nullable(),
  /** Viewer has blocked this user (false when signed out). */
  blockedByMe: z.boolean(),
});
export type PublicProfile = z.infer<typeof publicProfileSchema>;

/** GET /me */
export const meSchema = z.object({
  id: idSchema,
  username: z.string(),
  displayName: z.string(),
  email: z.email().nullable(),
  avatarUrl: z.url().nullable(),
  bio: z.string().nullable(),
  role: userRoleSchema,
  status: userStatusSchema,
  showVotes: z.boolean(),
  createdAt: timestampSchema,
  stats: userStatsSchema,
  badges: z.array(badgeSchema),
  /** Debates created in the last 24 h; the app can show "x of 3 left today". */
  debatesCreatedToday: z.number().int().nonnegative(),
  /** The user's own votes. Always present on /me, whatever showVotes says. */
  votes: z.array(profileVoteSchema),
  /** For Settings → Blocked users. */
  blockedUsers: z.array(blockedUserSchema),
});
export type Me = z.infer<typeof meSchema>;

/** PATCH /me. avatarKey comes from POST /uploads; null removes the avatar. */
export const patchMeBodySchema = z
  .object({
    username: z.string().regex(USERNAME_PATTERN, '3–30 letters, digits or _'),
    displayName: z.string().trim().min(1).max(LIMITS.displayName),
    bio: z.string().trim().max(LIMITS.bio).nullable(),
    avatarKey: z.string().min(1).max(256).nullable(),
    showVotes: z.boolean(),
  })
  .partial()
  .strict();
export type PatchMeBody = z.infer<typeof patchMeBodySchema>;
