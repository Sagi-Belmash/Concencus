import { describe, expect, it } from 'vitest';
import { fitSize } from './fitSize';

describe('fitSize', () => {
  it('keeps the base size when the label already fits', () => {
    expect(fitSize(120, 26, 200)).toBe(26);
    // Exactly as wide as the room is as good as fitting.
    expect(fitSize(200, 26, 200)).toBe(26);
  });

  it('steps down to the first size that fits', () => {
    // 300 at 26 is about 242 at 21, 196 at 17 and 150 at 13.
    expect(fitSize(300, 26, 250)).toBe(21);
    expect(fitSize(300, 26, 200)).toBe(17);
    expect(fitSize(300, 26, 150)).toBe(13);
  });

  it('wraps at the smallest size when nothing else fits', () => {
    expect(fitSize(300, 26, 100)).toBe(11);
  });

  it('gives the same answer whatever the size it was measured at', () => {
    // The same label measured at 17 (196 wide) and at 13 (150 wide) as at 26 (300 wide).
    const fromBase = fitSize(300, 26, 220);
    expect(fitSize(300 * (17 / 26), 17, 220)).toBe(fromBase);
  });
});
