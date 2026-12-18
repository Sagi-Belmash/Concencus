import { randomUUID } from 'node:crypto';
import { AppError, type ImageContentType, type UploadBody, type UploadResponse } from '@consensus/shared';
import { presignUrl } from './sigv4';

/** Seconds a presigned PUT stays valid. */
export const UPLOAD_URL_TTL_S = 600;

const EXTENSION: Record<ImageContentType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export type R2Config = {
  R2_ACCOUNT_ID?: string | undefined;
  R2_ACCESS_KEY_ID?: string | undefined;
  R2_SECRET_ACCESS_KEY?: string | undefined;
  R2_BUCKET?: string | undefined;
};

/** Every image key starts with this, so a key always names its uploader. */
export const userImagePrefix = (userId: string) => `u/${userId}/`;

/**
 * POST /uploads: a presigned R2 PUT for one image. The URL signs content-type and
 * content-length, so R2 refuses another type or size (max MAX_IMAGE_BYTES via the body schema).
 * Without R2 credentials (local dev) this fails clearly; text posts still work.
 */
export function createUpload(
  cfg: R2Config,
  userId: string,
  body: UploadBody,
  now: Date = new Date(),
): UploadResponse {
  const { R2_ACCOUNT_ID: account, R2_ACCESS_KEY_ID: keyId, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket } = cfg;
  if (!account || !keyId || !secret || !bucket) {
    throw new AppError('INTERNAL', 'Image uploads are not set up on this server');
  }
  const imageKey = `${userImagePrefix(userId)}${randomUUID()}.${EXTENSION[body.contentType]}`;
  const uploadUrl = presignUrl({
    method: 'PUT',
    host: `${account}.r2.cloudflarestorage.com`,
    path: `/${bucket}/${imageKey}`,
    region: 'auto',
    service: 's3',
    accessKeyId: keyId,
    secretAccessKey: secret,
    expiresIn: UPLOAD_URL_TTL_S,
    now,
    headers: { 'content-type': body.contentType, 'content-length': String(body.contentLength) },
  });
  return { uploadUrl, imageKey, expiresIn: UPLOAD_URL_TTL_S };
}
