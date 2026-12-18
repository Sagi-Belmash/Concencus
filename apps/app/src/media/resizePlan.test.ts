import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_SIDE, resizeTarget } from './resizePlan';

describe('resizeTarget', () => {
  it('keeps small or unknown-size images as they are', () => {
    expect(resizeTarget(800, 600)).toBeNull();
    expect(resizeTarget(MAX_IMAGE_SIDE, MAX_IMAGE_SIDE)).toBeNull();
    expect(resizeTarget(undefined, 4000)).toBeNull();
  });

  it('caps the longest side and keeps the aspect ratio', () => {
    expect(resizeTarget(4000, 3000)).toEqual({ width: MAX_IMAGE_SIDE });
    expect(resizeTarget(3000, 4000)).toEqual({ height: MAX_IMAGE_SIDE });
    expect(resizeTarget(2000, 2000)).toEqual({ width: MAX_IMAGE_SIDE });
  });
});
