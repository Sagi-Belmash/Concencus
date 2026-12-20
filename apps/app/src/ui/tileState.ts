import type { Side } from '@consensus/shared';
import type { TileState } from './HoldTile';

/** What a tile shows for one side once the viewer's side is known. Null: they have not answered, so it is open. */
export function tileStateFor(side: Side, mySide: Side | null): TileState {
  return mySide === null ? 'open' : mySide === side ? 'mine' : 'other';
}
