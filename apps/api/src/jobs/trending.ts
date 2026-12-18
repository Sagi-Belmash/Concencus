import { refreshHotScores, type Db } from '@consensus/db';

/** §2.15: recompute hot_score for open debates. Returns how many rows moved. */
export async function refreshTrending(db: Db): Promise<{ updated: number }> {
  return { updated: await refreshHotScores(db) };
}
