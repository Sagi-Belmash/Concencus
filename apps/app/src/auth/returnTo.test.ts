import { describe, expect, it } from 'vitest';
import { afterSignInPath, safeReturnTo, signInHref } from './returnTo';

describe('safeReturnTo', () => {
  it('accepts in-app paths', () => {
    expect(safeReturnTo('/d/42')).toBe('/d/42');
    expect(safeReturnTo('/d/42/t/7?x=1')).toBe('/d/42/t/7?x=1');
    expect(safeReturnTo(['/settings', '/other'])).toBe('/settings');
  });

  it('rejects open redirects and junk', () => {
    expect(safeReturnTo('//evil.com')).toBeNull();
    expect(safeReturnTo('/\\evil.com')).toBeNull();
    expect(safeReturnTo('https://evil.com')).toBeNull();
    expect(safeReturnTo('d/42')).toBeNull();
    expect(safeReturnTo('')).toBeNull();
    expect(safeReturnTo(undefined)).toBeNull();
  });

  it('never loops back to sign-in', () => {
    expect(safeReturnTo('/sign-in')).toBeNull();
    expect(safeReturnTo('/sign-in?returnTo=/d/1')).toBeNull();
  });
});

describe('signInHref', () => {
  it('encodes the return path', () => {
    expect(signInHref('/d/42/t/7')).toBe('/sign-in?returnTo=%2Fd%2F42%2Ft%2F7');
  });

  it('drops unsafe or missing return paths', () => {
    expect(signInHref('//evil.com')).toBe('/sign-in');
    expect(signInHref()).toBe('/sign-in');
  });

  it('round-trips through afterSignInPath', () => {
    const param = decodeURIComponent(signInHref('/d/42').split('returnTo=')[1] ?? '');
    expect(afterSignInPath(param)).toBe('/d/42');
    expect(afterSignInPath(undefined)).toBe('/');
  });
});
