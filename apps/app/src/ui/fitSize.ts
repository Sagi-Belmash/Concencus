import type { TxtSize } from './Txt';

/** The sizes a label steps down through, largest first. Below the last of them it wraps. */
export const FIT_STEPS: TxtSize[] = [21, 17, 13];
/** The size a label wraps at, when even the smallest step is too wide. */
export const WRAP_SIZE: TxtSize = 11;

/**
 * The size a label is drawn at so that it fits `room`: its own, if it is
 * already that narrow, else the first step down that is.
 *
 * `widthAtBase` is the label's width at `base`, and letter widths grow with
 * the size, close enough to pick a step.
 */
export function fitSize(widthAtBase: number, base: TxtSize, room: number): TxtSize {
  for (const size of [base, ...FIT_STEPS]) {
    if ((widthAtBase * size) / base <= room) return size;
  }
  return WRAP_SIZE;
}
