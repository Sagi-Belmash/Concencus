import { isAppError, MAX_IMAGE_BYTES, uploadBodySchema } from '@consensus/shared';
import { describe, expect, it } from 'vitest';
import { presignUrl } from './sigv4';
import { createUpload, UPLOAD_URL_TTL_S } from './uploads';

describe('presignUrl', () => {
  // AWS's published example: "Query string request authentication" (GET /test.txt, 24 h).
  it('matches the AWS SigV4 presigned URL test vector', () => {
    const url = presignUrl({
      method: 'GET',
      host: 'examplebucket.s3.amazonaws.com',
      path: '/test.txt',
      region: 'us-east-1',
      service: 's3',
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      expiresIn: 86400,
      now: new Date('2013-05-24T00:00:00Z'),
    });
    expect(url).toContain('X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request');
    expect(url).toContain(
      'X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404',
    );
  });
});

const cfg = { R2_ACCOUNT_ID: 'acc', R2_ACCESS_KEY_ID: 'key', R2_SECRET_ACCESS_KEY: 'secret', R2_BUCKET: 'imgs' };
const userId = '11111111-1111-4111-8111-111111111111';

describe('createUpload', () => {
  it('keys images under the user and signs type + size', () => {
    const res = createUpload(cfg, userId, { contentType: 'image/png', contentLength: 1234 });
    expect(res.imageKey).toMatch(new RegExp(`^u/${userId}/[0-9a-f-]{36}\\.png$`));
    expect(res.expiresIn).toBe(UPLOAD_URL_TTL_S);
    const url = new URL(res.uploadUrl);
    expect(url.host).toBe('acc.r2.cloudflarestorage.com');
    expect(url.pathname).toBe(`/imgs/${res.imageKey}`);
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toBe('content-length;content-type;host');
  });

  it('fails clearly without R2 credentials', () => {
    let err: unknown;
    try {
      createUpload({}, userId, { contentType: 'image/jpeg', contentLength: 1 });
    } catch (e) {
      err = e;
    }
    expect(isAppError(err) && err.message).toMatch(/not set up/);
  });

  it('body schema rejects non-images and files over the cap', () => {
    expect(uploadBodySchema.safeParse({ contentType: 'image/gif', contentLength: 1 }).success).toBe(false);
    expect(uploadBodySchema.safeParse({ contentType: 'image/jpeg', contentLength: MAX_IMAGE_BYTES + 1 }).success).toBe(
      false,
    );
    expect(uploadBodySchema.safeParse({ contentType: 'image/jpeg' }).success).toBe(false);
  });
});
