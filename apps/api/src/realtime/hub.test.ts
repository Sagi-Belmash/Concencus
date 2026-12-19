import { describe, expect, it } from 'vitest';
import { createHub, type Sink } from './hub';

const sink = () => {
  const got: string[] = [];
  const s: Sink & { got: string[] } = { got, send: (d) => void got.push(d) };
  return s;
};

describe('hub', () => {
  it('delivers only to watchers of that debate', () => {
    const hub = createHub(5);
    const a = sink();
    const b = sink();
    hub.subscribe(a, 'd1');
    hub.subscribe(b, 'd2');
    hub.deliver('d1', 'x');
    expect(a.got).toEqual(['x']);
    expect(b.got).toEqual([]);
  });

  it('unsubscribe and remove stop delivery', () => {
    const hub = createHub(5);
    const a = sink();
    hub.subscribe(a, 'd1');
    hub.subscribe(a, 'd2');
    hub.unsubscribe(a, 'd1');
    hub.deliver('d1', 'x');
    hub.remove(a);
    hub.deliver('d2', 'y');
    expect(a.got).toEqual([]);
    expect(hub.watcherCount('d2')).toBe(0);
  });

  it('caps subscriptions per socket (re-subscribing the same debate is fine)', () => {
    const hub = createHub(2);
    const a = sink();
    expect(hub.subscribe(a, 'd1')).toBe(true);
    expect(hub.subscribe(a, 'd2')).toBe(true);
    expect(hub.subscribe(a, 'd2')).toBe(true);
    expect(hub.subscribe(a, 'd3')).toBe(false);
  });

  it('a throwing socket does not stop delivery to others', () => {
    const hub = createHub(5);
    const bad: Sink = {
      send: () => {
        throw new Error('closed');
      },
    };
    const good = sink();
    hub.subscribe(bad, 'd1');
    hub.subscribe(good, 'd1');
    hub.deliver('d1', 'x');
    expect(good.got).toEqual(['x']);
  });
});
