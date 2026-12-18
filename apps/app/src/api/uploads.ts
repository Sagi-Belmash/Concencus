import type { ImageContentType, UploadResponse } from '@consensus/shared';
import { api, ApiError, newIdempotencyKey } from './client';
import { USE_MOCKS } from './config';
import { respond } from './mock/respond';

export function requestUpload(contentType: ImageContentType): Promise<UploadResponse> {
  if (USE_MOCKS) {
    return respond(() => ({
      uploadUrl: 'https://mock.invalid/upload',
      imageKey: `mock/${newIdempotencyKey()}`,
      expiresIn: 600,
    }));
  }
  return api('POST', '/uploads', { body: { contentType } });
}

/** Presign, then PUT the local file to R2. Returns the imageKey for the post body. */
export async function uploadImage(localUri: string, contentType: ImageContentType): Promise<string> {
  const { uploadUrl, imageKey } = await requestUpload(contentType);
  if (USE_MOCKS) return imageKey;
  const file = await fetch(localUri).then((r) => r.blob());
  const res = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: file });
  if (!res.ok) throw new ApiError('INTERNAL', 'Image upload failed', res.status);
  return imageKey;
}
