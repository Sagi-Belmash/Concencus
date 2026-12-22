import { describe, expect, it } from 'vitest';
import { endsAtFor } from './endDate';

const now = new Date(2026, 11, 18, 21, 30);

describe('endsAtFor', () => {
  it('is null with no end and now + preset otherwise', () => {
    expect(endsAtFor('none', now)).toBeNull();
    expect(endsAtFor('3d', now)?.getTime()).toBe(now.getTime() + 3 * 86_400_000);
  });
});
