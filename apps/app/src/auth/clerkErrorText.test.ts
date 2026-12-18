import { describe, expect, it } from 'vitest';
import { clerkErrorCode, clerkErrorText } from './clerkErrorText';

describe('clerkErrorText', () => {
  it('maps API error codes to friendly text', () => {
    const err = { code: 'api_response_error', errors: [{ code: 'form_code_incorrect', message: 'Incorrect code' }] };
    expect(clerkErrorCode(err)).toBe('form_code_incorrect');
    expect(clerkErrorText(err)).toMatch(/code is not right/);
  });

  it('falls back to longMessage, then message', () => {
    expect(clerkErrorText({ errors: [{ code: 'x', message: 'short', longMessage: 'long one' }] })).toBe('long one');
    expect(clerkErrorText({ code: 'y', message: 'plain' })).toBe('plain');
  });

  it('handles junk', () => {
    expect(clerkErrorCode(null)).toBeNull();
    expect(clerkErrorText(undefined)).toMatch(/Something went wrong/);
  });
});
