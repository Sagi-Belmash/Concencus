import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { IconName } from './iconTypes';

// Native has no SVG and the project carries no icon library, so each icon is
// drawn from the same 24-grid with plain views: a stroke is a thin rounded bar,
// placed by its midpoint and turned about it.

// On the web an icon is drawn in `currentColor`. Here a colour has to be a fill,
// so a text class is swapped for the matching background class through this fixed
// table (a computed class name would never reach the Tailwind build).
const FILL: Record<string, string> = {
  'text-ink': 'bg-ink',
  'text-ink2': 'bg-ink2',
  'text-ink3': 'bg-ink3',
  'text-solid': 'bg-solid',
  'text-onSolid': 'bg-onSolid',
  'text-onA': 'bg-onA',
  'text-onB': 'bg-onB',
  'text-onWash': 'bg-onWash',
  'text-onGreyed': 'bg-onGreyed',
  'text-sideA': 'bg-sideA',
  'text-sideB': 'bg-sideB',
  'text-sideBEdge': 'bg-sideBEdge',
  'text-danger': 'bg-danger',
  'text-ok': 'bg-ok',
  'text-flame': 'bg-flame',
};

type Pt = readonly [number, number];

interface Pen {
  /** One grid unit, in px. */
  k: number;
  /** Stroke thickness, in px. */
  s: number;
  fill: string;
}

export interface IconNativeProps {
  name: IconName;
  size?: number;
  className?: string;
}

export function IconNative({ name, size = 16, className }: IconNativeProps) {
  const k = size / 24;
  const pen: Pen = { k, s: 1.5 * k, fill: FILL[className ?? ''] ?? 'bg-ink' };
  const { s, fill } = pen;
  const out: ReactNode[] = [];
  const put = (node: ReactNode) => out.push(<View key={out.length}>{node}</View>);

  /** A stroke from a to b. */
  const line = (a: Pt, b: Pt) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) * k;
    put(
      <View
        className={fill}
        style={{
          position: 'absolute',
          width: len,
          height: s,
          left: ((a[0] + b[0]) / 2) * k - len / 2,
          top: ((a[1] + b[1]) / 2) * k - s / 2,
          borderRadius: s,
          transform: [{ rotate: `${(Math.atan2(dy, dx) * 180) / Math.PI}deg` }],
        }}
      />,
    );
  };

  /** A polyline through its points. */
  const lines = (points: readonly Pt[]) => {
    for (let i = 1; i < points.length; i++) line(points[i - 1]!, points[i]!);
  };

  /** A circle outline of radius r. */
  const ring = (c: Pt, r: number) => {
    const d = 2 * r * k;
    put(
      <View
        className={fill}
        style={{
          position: 'absolute',
          left: c[0] * k - r * k,
          top: c[1] * k - r * k,
          width: d,
          height: d,
          borderWidth: s,
          borderRadius: d / 2,
        }}
      />,
    );
  };

  /** A filled dot. */
  const dot = (c: Pt, r: number) => {
    const d = 2 * r * k;
    put(
      <View
        className={fill}
        style={{ position: 'absolute', left: c[0] * k - r * k, top: c[1] * k - r * k, width: d, height: d, borderRadius: d / 2 }}
      />,
    );
  };

  /** A rounded rectangle outline. */
  const box = (c: Pt, w: number, h: number, r: number) => {
    put(
      <View
        className={fill}
        style={{
          position: 'absolute',
          left: c[0] * k,
          top: c[1] * k,
          width: w * k,
          height: h * k,
          borderWidth: s,
          borderRadius: r * k,
        }}
      />,
    );
  };

  switch (name) {
    case 'search':
      ring([11, 11], 7.8);
      line([16, 16], [20, 20]);
      break;
    case 'swap':
      lines([[3, 8], [16, 8]]);
      lines([[13, 5], [16, 8], [19, 11]]);
      lines([[21, 16], [8, 16]]);
      lines([[11, 13], [8, 16], [5, 19]]);
      break;
    case 'reply':
      lines([[9, 14], [4, 10], [9, 6]]);
      lines([[4, 10], [13, 10], [19, 15], [20, 17], [20, 19]]);
      break;
    case 'bolt':
      lines([[13, 3], [8, 13], [12, 13], [11, 21], [16, 11], [12, 11], [13, 5]]);
      break;
    case 'flame':
      // Straight segments stand in for the flame's curves.
      lines([[12, 2], [9.4, 7.6], [6.4, 11.5], [6, 14], [6.6, 17.5], [9, 20.3], [12.4, 21], [16, 19.3], [18.6, 16.5], [19, 14.6], [17, 9.8], [16, 8.3], [14, 10.6], [12, 2]]);
      break;
    case 'share':
      ring([8, 15], 3.6);
      ring([16, 9], 3.6);
      line([10.6, 12.6], [13.4, 11.4]);
      break;
    case 'bookmark':
      lines([[6, 20], [6, 4], [18, 4], [18, 20], [12, 15.5], [6, 20]]);
      break;
    case 'flag':
      line([5, 21], [5, 4]);
      lines([[5, 4], [14, 4], [15, 6], [20, 6], [20, 15], [14, 15], [13, 13], [5, 13]]);
      break;
    case 'chevronLeft':
      lines([[15, 6], [9, 12], [15, 18]]);
      break;
    case 'chevronRight':
      lines([[9, 6], [15, 12], [9, 18]]);
      break;
    case 'chevronDown':
      lines([[6, 9], [12, 15], [18, 9]]);
      break;
    case 'image':
      box([3, 4], 18, 16, 3);
      dot([9, 10], 1.7);
      lines([[5, 17], [9, 13.5], [13, 16.5], [16, 14.5], [19, 17]]);
      break;
    case 'check':
      lines([[5, 12.5], [9.5, 17], [19, 7]]);
      break;
    case 'home':
      lines([[3, 10], [12, 3], [21, 10]]);
      lines([[4, 9], [4, 20], [9, 20], [9, 13], [15, 13], [15, 20], [20, 20], [20, 9]]);
      break;
    case 'trending':
      lines([[3, 17], [9, 11], [13, 15], [20, 8]]);
      lines([[14, 8], [20, 8], [20, 14]]);
      break;
    case 'clock':
      ring([12, 12], 8);
      lines([[12, 8], [12, 12], [15, 14]]);
      break;
    case 'user':
      ring([12, 8], 4);
      lines([[4, 21], [5.5, 17.5], [18.5, 17.5], [20, 21]]);
      break;
    case 'settings':
      ring([12, 12], 3.2);
      line([12, 3], [12, 5.2]);
      line([12, 18.8], [12, 21]);
      line([3, 12], [5.2, 12]);
      line([18.8, 12], [21, 12]);
      line([5.6, 5.6], [7.2, 7.2]);
      line([16.8, 16.8], [18.4, 18.4]);
      line([18.4, 5.6], [16.8, 7.2]);
      line([7.2, 16.8], [5.6, 18.4]);
      break;
    case 'shield':
      lines([[12, 3], [20, 6], [20, 12], [17.5, 18], [12, 21], [6.5, 18], [4, 12], [4, 6], [12, 3]]);
      break;
    case 'sun':
      ring([12, 12], 4);
      line([12, 2], [12, 4]);
      line([12, 20], [12, 22]);
      line([4.9, 4.9], [6.3, 6.3]);
      line([17.7, 17.7], [19.1, 19.1]);
      line([2, 12], [4, 12]);
      line([20, 12], [22, 12]);
      line([4.9, 19.1], [6.3, 17.7]);
      line([17.7, 6.3], [19.1, 4.9]);
      break;
    case 'moon':
      // A ring with a bite taken out of it: the arc the crescent leaves.
      lines([[21, 12.8], [20.6, 9.6], [19, 6.8], [16.2, 4.8], [13, 3.2], [11.2, 3]]);
      lines([[11.2, 3], [13.4, 4.6], [14.8, 7], [15.4, 9.8], [15, 12.8], [13.6, 15.4], [11.4, 17.4], [8.6, 18.6], [5.8, 18.6]]);
      lines([[5.8, 18.6], [7.6, 20.2], [10, 21], [13, 20.8], [16, 19.4], [18.6, 16.8], [20.4, 13.6], [21, 10.8]]);
      break;
    case 'monitor':
      box([3, 4], 18, 13, 2);
      line([9, 21], [15, 21]);
      break;
    case 'download':
      line([12, 5], [12, 19]);
      lines([[6, 13], [12, 19], [18, 13]]);
      break;
    case 'trash':
      line([4, 7], [20, 7]);
      lines([[9, 7], [9, 5], [15, 5], [15, 7]]);
      lines([[6, 7], [7, 20], [17, 20], [18, 7]]);
      break;
    case 'lock':
      box([4, 10], 16, 10, 2.5);
      lines([[8, 10], [8, 7], [9, 4.8], [12, 4], [15, 4.8], [16, 7], [16, 10]]);
      break;
    case 'plus':
      line([12, 5], [12, 19]);
      line([5, 12], [19, 12]);
      break;
    case 'close':
      line([6, 6], [18, 18]);
      line([18, 6], [6, 18]);
      break;
    case 'edit':
      lines([[4, 20], [8, 20], [18.5, 9.5], [15.5, 6.5], [5, 17], [4, 20]]);
      break;
    case 'info':
      ring([12, 12], 9);
      line([12, 8], [12, 13]);
      dot([12, 16.5], 0.9);
      break;
  }

  return (
    <View style={{ width: size, height: size }} accessible={false}>
      {out}
    </View>
  );
}
