import { afterEach, describe, expect, it } from 'vitest';
import { getToken, setTokenSource } from './token';

describe('getToken', () => {
  afterEach(() => setTokenSource(null));

  it('is null by default (anonymous)', async () => {
    expect(await getToken()).toBeNull();
  });

  it('returns the token from the registered source', async () => {
    setTokenSource(async () => 'jwt-123');
    expect(await getToken()).toBe('jwt-123');
  });

  it('returns null instead of throwing when the source fails', async () => {
    setTokenSource(async () => {
      throw new Error('clerk offline');
    });
    expect(await getToken()).toBeNull();
  });

  it('goes back to anonymous when the source is cleared', async () => {
    setTokenSource(async () => 'jwt-123');
    setTokenSource(null);
    expect(await getToken()).toBeNull();
  });
});
