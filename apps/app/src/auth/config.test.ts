import { describe, expect, it } from 'vitest';
import { isAuthMisconfigured } from './config';

describe('isAuthMisconfigured', () => {
  it('flags the real API without a Clerk key', () => {
    expect(isAuthMisconfigured(false, '')).toBe(true);
    expect(isAuthMisconfigured(false, '   ')).toBe(true);
  });

  it('is fine with mocks, or with a Clerk key', () => {
    expect(isAuthMisconfigured(true, '')).toBe(false);
    expect(isAuthMisconfigured(false, 'pk_test_123')).toBe(false);
    expect(isAuthMisconfigured(true, 'pk_test_123')).toBe(false);
  });
});
