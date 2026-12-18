import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createThrottle } from './throttle';

describe('createThrottle (leading + trailing, latest wins, per key)', () => {
  let sent: Array<[string, number]>;
  const make = () => createThrottle<number>(1000, (key, value) => void sent.push([key, value]));

  beforeEach(() => {
    vi.useFakeTimers();
    sent = [];
  });
  afterEach(() => vi.useRealTimers());

  it('sends the first value immediately', () => {
    make().push('d1', 1);
    expect(sent).toEqual([['d1', 1]]);
  });

  it('holds values inside the window and sends only the latest on the trailing edge', () => {
    const t = make();
    t.push('d1', 1);
    t.push('d1', 2);
    t.push('d1', 3);
    expect(sent).toEqual([['d1', 1]]);
    vi.advanceTimersByTime(999);
    expect(sent).toEqual([['d1', 1]]);
    vi.advanceTimersByTime(1);
    expect(sent).toEqual([
      ['d1', 1],
      ['d1', 3],
    ]);
  });

  it('never sends more than once per window under a steady stream', () => {
    const t = make();
    for (let i = 0; i < 50; i++) {
      t.push('d1', i);
      vi.advanceTimersByTime(100);
    }
    vi.advanceTimersByTime(2000);
    // 5 s of pushes → leading + one per second, last value always delivered.
    expect(sent.length).toBeLessThanOrEqual(6);
    expect(sent.at(-1)).toEqual(['d1', 49]);
  });

  it('sends immediately again once a quiet window has passed', () => {
    const t = make();
    t.push('d1', 1);
    vi.advanceTimersByTime(1000);
    t.push('d1', 2);
    expect(sent).toEqual([
      ['d1', 1],
      ['d1', 2],
    ]);
  });

  it('keys are independent', () => {
    const t = make();
    t.push('d1', 1);
    t.push('d2', 1);
    expect(sent).toEqual([
      ['d1', 1],
      ['d2', 1],
    ]);
  });

  it('close() drops pending values and timers', () => {
    const t = make();
    t.push('d1', 1);
    t.push('d1', 2);
    t.close();
    vi.advanceTimersByTime(5000);
    expect(sent).toEqual([['d1', 1]]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
