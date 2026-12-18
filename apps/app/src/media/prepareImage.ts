import { MAX_IMAGE_BYTES, type ImageContentType } from '@consensus/shared';
import { manipulateAsync, SaveFormat, type Action } from 'expo-image-manipulator';
import { JPEG_QUALITIES, resizeTarget } from './resizePlan';

/** A picked image, e.g. an expo-image-picker asset. */
export type PickedImage = { uri: string; width?: number; height?: number };

/** Ready to upload: pass contentType + size to POST /uploads, then PUT the file at uri. */
export type PreparedImage = { uri: string; contentType: ImageContentType; size: number };

export class ImageTooLargeError extends Error {
  constructor() {
    super('This image is too large, even after shrinking it. Try another one.');
    this.name = 'ImageTooLargeError';
  }
}

async function byteSize(uri: string): Promise<number> {
  const blob = await fetch(uri).then((r) => r.blob());
  return blob.size;
}

/**
 * Shrinks to max 1280 px on the longest side and re-encodes as JPEG (also strips EXIF/GPS).
 * Lowers quality until it fits MAX_IMAGE_BYTES. Works on web, iOS and Android.
 */
export async function prepareImage(image: PickedImage): Promise<PreparedImage> {
  const target = resizeTarget(image.width, image.height);
  const actions: Action[] = target ? [{ resize: target }] : [];
  for (const compress of JPEG_QUALITIES) {
    const out = await manipulateAsync(image.uri, actions, { compress, format: SaveFormat.JPEG });
    const size = await byteSize(out.uri);
    if (size <= MAX_IMAGE_BYTES) return { uri: out.uri, contentType: 'image/jpeg', size };
  }
  throw new ImageTooLargeError();
}
