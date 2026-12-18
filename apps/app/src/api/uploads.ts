import type { UploadBody, UploadResponse } from '@consensus/shared';
import { prepareImage, type PickedImage } from '../media/prepareImage';
import { api, ApiError, newIdempotencyKey } from './client';
import { USE_MOCKS } from './config';
import { respond } from './mock/respond';

export function requestUpload(body: UploadBody): Promise<UploadResponse> {
  if (USE_MOCKS) {
    return respond(() => ({
      uploadUrl: 'https://mock.invalid/upload',
      imageKey: `mock/${newIdempotencyKey()}`,
      expiresIn: 600,
    }));
  }
  return api('POST', '/uploads', { body });
}

/** Shrink + re-encode, presign, then PUT to R2. Returns the imageKey for the post body. */
export async function uploadImage(image: PickedImage): Promise<string> {
  const { uri, contentType, size } = await prepareImage(image);
  const { uploadUrl, imageKey } = await requestUpload({ contentType, contentLength: size });
  if (USE_MOCKS) return imageKey;
  // The blob sets Content-Length, which must equal the presigned contentLength.
  const file = await fetch(uri).then((r) => r.blob());
  const res = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: file });
  if (!res.ok) throw new ApiError('INTERNAL', 'Image upload failed', res.status);
  return imageKey;
}
