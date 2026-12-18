import type { ServerEvent } from '@consensus/shared';
import { Redis } from 'ioredis';
import { describe, expect, it, vi } from 'vitest';
import { createRedisPublisher, PUBLISHER_REDIS_OPTIONS } from './publisher';

const D = '00000000-0000-4000-8000-000000000001';
const counts = (votesA: number): ServerEvent => ({
  type: 'counts.updated',
  debateId: D,
  counts: { votesA, votesB: 0, changesToA: 0, changesToB: 0, argumentCount: 0 },
});
const log = () => ({ warn: vi.fn() });

describe('createRedisPublisher', () => {
  it('returns without waiting for Redis (a hung Redis cannot delay a vote)', () => {
    const redis = { publish: vi.fn(() => new Promise<never>(() => {})) };
    const p = createRedisPublisher(redis, log());
    expect(p.publish(D, counts(1))).toBeUndefined();
    expect(redis.publish).toHaveBeenCalledWith(`debate:${D}`, JSON.stringify(counts(1)));
    p.close();
  });

  it('a failed publish is logged, never thrown', async () => {
    const l = log();
    const p = createRedisPublisher({ publish: () => Promise.reject(new Error('down')) }, l);
    p.publish(D, { type: 'pong' });
    await vi.waitFor(() => expect(l.warn).toHaveBeenCalledOnce());
    p.close();
  });

  it('throttles counts.updated but passes other events straight through', () => {
    const redis = { publish: vi.fn(() => Promise.resolve(1)) };
    const p = createRedisPublisher(redis, log());
    p.publish(D, counts(1));
    p.publish(D, counts(2));
    p.publish(D, { type: 'pong' });
    p.publish(D, { type: 'pong' });
    expect(redis.publish).toHaveBeenCalledTimes(3);
    p.close();
  });

  it('the trailing edge sends counts re-read from the DB, not the last (maybe older) value pushed', async () => {
    vi.useFakeTimers();
    try {
      const redis = { publish: vi.fn(() => Promise.resolve(1)) };
      const readCounts = vi.fn(() =>
        Promise.resolve({ votesA: 6, votesB: 0, changesToA: 0, changesToB: 0, argumentCount: 0 }),
      );
      const p = createRedisPublisher(redis, log(), readCounts);
      p.publish(D, counts(4)); // leading edge: sent as is
      // Votes committed as 5 then 6, but published 6 then 5: the last push is stale.
      p.publish(D, counts(6));
      p.publish(D, counts(5));
      await vi.advanceTimersByTimeAsync(1000);
      expect(readCounts).toHaveBeenCalledOnce();
      expect(redis.publish).toHaveBeenLastCalledWith(`debate:${D}`, JSON.stringify(counts(6)));
      p.close();
    } finally {
      vi.useRealTimers();
    }
  });

  it('falls back to the pushed value when the DB re-read fails', async () => {
    vi.useFakeTimers();
    try {
      const redis = { publish: vi.fn(() => Promise.resolve(1)) };
      const l = log();
      const p = createRedisPublisher(redis, l, () => Promise.reject(new Error('db down')));
      p.publish(D, counts(1));
      p.publish(D, counts(2));
      await vi.advanceTimersByTimeAsync(1000);
      expect(redis.publish).toHaveBeenLastCalledWith(`debate:${D}`, JSON.stringify(counts(2)));
      expect(l.warn).toHaveBeenCalled();
      p.close();
    } finally {
      vi.useRealTimers();
    }
  });

  it('the real publisher connection fails fast while Redis is unreachable', async () => {
    // Port 1: nothing listens there. No offline queue → rejects instead of waiting for a reconnect.
    const redis = new Redis('redis://127.0.0.1:1', { ...PUBLISHER_REDIS_OPTIONS, lazyConnect: true });
    redis.on('error', () => {});
    const started = Date.now();
    await expect(redis.publish('debate:x', '{}')).rejects.toThrow();
    expect(Date.now() - started).toBeLessThan(500);
    redis.disconnect();
  });
});
