import { createElement, type ReactElement } from 'react';
import type { IconName } from './iconTypes';

// The prototype's icons, 1.5px strokes on a 24-grid. Each is a list of
// (tag, attributes) so nothing is ever handed to an HTML parser.
type Circle = ['circle', { cx: number; cy: number; r: number }];
type Rect = ['rect', { x: number; y: number; width: number; height: number; rx: number }];
type Path = ['path', { d: string }];
type Mark = Circle | Rect | Path;

const circle = (cx: number, cy: number, r: number): Circle => ['circle', { cx, cy, r }];
const rect = (x: number, y: number, width: number, height: number, rx: number): Rect => ['rect', { x, y, width, height, rx }];
const path = (d: string): Path => ['path', { d }];

const MARKS: Record<IconName, Mark[]> = {
  search: [circle(11, 11, 7), path('M20 20l-3.5-3.5')],
  swap: [path('M3 8h13l-3-3'), path('M21 16H8l3 3')],
  reply: [path('M9 14l-5-4 5-4'), path('M4 10h9a7 7 0 0 1 7 7v2')],
  bolt: [path('M13 3L5 13h5l-1 8 8-10h-5l1-8z')],
  share: [
    path('M9 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1'),
    path('M15 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1'),
  ],
  bookmark: [path('M6 4h12v16l-6-4-6 4z')],
  flag: [path('M5 21V4h9l1 2h5v9h-6l-1-2H5')],
  chevronLeft: [path('M15 6l-6 6 6 6')],
  chevronRight: [path('M9 6l6 6-6 6')],
  chevronDown: [path('M6 9l6 6 6-6')],
  image: [rect(3, 4, 18, 16, 3), circle(9, 10, 1.6), path('M4 17l5-4 4 3 3-2 4 3')],
  check: [path('M5 12.5l4.5 4.5L19 7')],
  home: [path('M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z')],
  trending: [path('M3 17l6-6 4 4 7-7'), path('M14 8h6v6')],
  clock: [circle(12, 12, 8), path('M12 8v4l3 2')],
  user: [circle(12, 8, 4), path('M4 21a8 8 0 0 1 16 0')],
  settings: [
    circle(12, 12, 3.2),
    path('M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6'),
  ],
  shield: [path('M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z')],
  sun: [
    circle(12, 12, 4),
    path('M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'),
  ],
  moon: [path('M21 12.8A9 9 0 0 1 11.2 3a7 7 0 0 0 9.8 9.8z')],
  monitor: [rect(3, 4, 18, 13, 2), path('M9 21h6')],
  download: [path('M12 5v14'), path('M6 13l6 6 6-6')],
  trash: [path('M4 7h16'), path('M9 7V5h6v2'), path('M6 7l1 13h10l1-13')],
  lock: [rect(4, 10, 16, 10, 2.5), path('M8 10V7a4 4 0 0 1 8 0v3')],
  plus: [path('M12 5v14'), path('M5 12h14')],
  close: [path('M6 6l12 12'), path('M18 6L6 18')],
  edit: [path('M4 20h4L18.5 9.5a2.1 2.1 0 0 0 0-3l-1-1a2.1 2.1 0 0 0-3 0L4 16z')],
  info: [circle(12, 12, 9), path('M12 8v5'), path('M12 16.5v.01')],
  // Filled in use: the mark on an argument that is still changing minds.
  flame: [
    path('M12 2c.6 3.5-1.4 5-3 6.6C7.1 10.4 6 12 6 14.3 6 18 8.9 21 12.4 21S19 18.3 19 14.6c0-2.6-1.3-4.6-3-6.3-.4 1.2-1.2 2-2 2.3.6-2.4.3-5.6-2-8.6z'),
  ],
};

/** The icon as a real SVG element. Web only: native has no SVG, so it draws IconNative instead. */
/** `filled` paints the shape in the current colour, for an icon that marks a choice: a bolt that was pressed, a debate that was saved. */
export function iconSvg(name: IconName, size: number, filled = false): ReactElement {
  return createElement(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: filled ? 'currentColor' : 'none',
      stroke: 'currentColor',
      strokeWidth: 1.5,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block' },
    },
    ...MARKS[name].map(([tag, attrs]) => createElement(tag, attrs as Record<string, number>)),
  );
}
