/** Longest side after resize. Enough for a post image on any screen. */
export const MAX_IMAGE_SIDE = 1280;

/** JPEG qualities to try, best first, until the file fits MAX_IMAGE_BYTES. */
export const JPEG_QUALITIES = [0.8, 0.6, 0.4] as const;

export type ResizeTarget = { width: number } | { height: number } | null;

/**
 * How to scale an image so its longest side is at most `maxSide`, keeping the aspect ratio.
 * null = already small enough (or size unknown): keep the original size.
 */
export function resizeTarget(width: number | undefined, height: number | undefined, maxSide = MAX_IMAGE_SIDE): ResizeTarget {
  if (!width || !height) return null;
  if (width <= maxSide && height <= maxSide) return null;
  return width >= height ? { width: maxSide } : { height: maxSide };
}
