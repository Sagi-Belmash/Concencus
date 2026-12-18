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

/**
 * Shrink + re-encode the picked image, presign, then PUT it to R2.
 * The presigned URL signs content-type and content-length, so the bytes we PUT
 * must be exactly the size we asked for. Returns the imageKey for the post body.
 * Throws ImageTooLargeError if the image can't be made small enough.
 */
export async function uploadImage(picked: PickedImage): Promise<string> {
  const prepared = await prepareImage(picked);
  const { uploadUrl, imageKey } = await requestUpload({
    contentType: prepared.contentType,
    contentLength: prepared.size,
  });
  if (USE_MOCKS) return imageKey;
  const file = await fetch(prepared.uri).then((r) => r.blob());
  if (file.size !== prepared.size) throw new ApiError('INTERNAL', 'Image upload failed', 0);
  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': prepared.contentType },
    body: file,
  });
  if (!res.ok) throw new ApiError('INTERNAL', 'Image upload failed', res.status);
  return imageKey;
}
