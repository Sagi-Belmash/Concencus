import { z } from 'zod';
import {
  IMAGE_CONTENT_TYPES,
  LIMITS,
  MAX_IMAGE_BYTES,
  MODERATION_ACTIONS,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
} from '../constants';
import { idSchema, paginated, paginationQuerySchema, text, timestampSchema } from './common';
import { userRefSchema } from './users';

/** POST /uploads → presigned R2 PUT. Use imageKey in argument/reply/avatar bodies. */
export const uploadBodySchema = z
  .object({
    contentType: z.enum(IMAGE_CONTENT_TYPES),
    /** Exact file size in bytes; the PUT must send this Content-Length. */
    contentLength: z.number().int().positive().max(MAX_IMAGE_BYTES),
  })
  .strict();
export type UploadBody = z.infer<typeof uploadBodySchema>;
export const uploadResponseSchema = z.object({
  uploadUrl: z.url(),
  imageKey: z.string(),
  /** Seconds until uploadUrl expires. */
  expiresIn: z.number().int().positive(),
});
export type UploadResponse = z.infer<typeof uploadResponseSchema>;

export const reportTargetTypeSchema = z.enum(REPORT_TARGET_TYPES);
export const reportStatusSchema = z.enum(REPORT_STATUSES);
export const moderationActionSchema = z.enum(MODERATION_ACTIONS);

/** POST /reports → 201 { id } */
export const reportBodySchema = z
  .object({
    targetType: reportTargetTypeSchema,
    targetId: idSchema,
    reason: text(LIMITS.reportReason),
  })
  .strict();
export type ReportBody = z.infer<typeof reportBodySchema>;
export const createdIdResponseSchema = z.object({ id: idSchema });

/** PUT/DELETE /blocks/:userId → 200 */
export const blockResponseSchema = z.object({ userId: idSchema, blocked: z.boolean() });
export type BlockResponse = z.infer<typeof blockResponseSchema>;

/** GET /admin/reports?status=open&cursor= : grouped per target, ordered by reportCount desc. */
export const adminReportsQuerySchema = paginationQuerySchema.extend({
  status: reportStatusSchema.default('open'),
});
export const adminReportSchema = z.object({
  id: idSchema,
  targetType: reportTargetTypeSchema,
  targetId: idSchema,
  /** Short text of the target (title/body/username) for the queue. */
  targetPreview: z.string(),
  /** Current status of the target (e.g. visible/hidden, open/locked, active/suspended). */
  targetStatus: z.string(),
  reason: z.string(),
  reporter: userRefSchema,
  reportCount: z.number().int().positive(),
  status: reportStatusSchema,
  createdAt: timestampSchema,
});
export type AdminReport = z.infer<typeof adminReportSchema>;
export const adminReportsPageSchema = paginated(adminReportSchema);
export type AdminReportsPage = z.infer<typeof adminReportsPageSchema>;

/** POST /admin/actions → 201 { id }. Logged in moderation_actions. */
export const adminActionBodySchema = z
  .object({
    action: moderationActionSchema,
    targetType: reportTargetTypeSchema,
    targetId: idSchema,
    reason: text(LIMITS.reportReason),
    /** Resolve this report as actioned/dismissed in the same call. */
    reportId: idSchema.optional(),
  })
  .strict();
export type AdminActionBody = z.infer<typeof adminActionBodySchema>;

/** GET /admin/actions?cursor= : audit log. */
export const adminActionSchema = z.object({
  id: idSchema,
  moderator: userRefSchema,
  action: moderationActionSchema,
  targetType: reportTargetTypeSchema,
  targetId: idSchema,
  reason: z.string(),
  createdAt: timestampSchema,
});
export type AdminAction = z.infer<typeof adminActionSchema>;
export const adminActionsPageSchema = paginated(adminActionSchema);
export type AdminActionsPage = z.infer<typeof adminActionsPageSchema>;

/** GET /me/export : free-form JSON download; only the envelope is fixed. */
export const exportSchema = z
  .object({
    exportedAt: timestampSchema,
    user: z.record(z.string(), z.unknown()),
  })
  .loose();
export type DataExport = z.infer<typeof exportSchema>;

/** GET /health */
export const healthResponseSchema = z.object({ ok: z.literal(true), version: z.string().optional() });
