import { AppError, PAGE_SIZE, type Paginated } from '@consensus/shared';
import { sql, type AnyColumn, type SQL } from 'drizzle-orm';
import { z } from 'zod';

/**
 * Keyset pagination. A cursor holds the last row's sort value (as Postgres text, so no
 * precision is lost) and its id. `at` freezes "now" for scores that decay with time,
 * so the order stays the same from page to page.
 */
const cursorSchema = z.object({
  v: z.string().max(64),
  id: z.uuid(),
  at: z.iso.datetime().optional(),
});
export type Cursor = z.infer<typeof cursorSchema>;

export function encodeCursor(c: Cursor): string {
  return Buffer.from(JSON.stringify(c), 'utf8').toString('base64url');
}

export function decodeCursor(raw: string | undefined): Cursor | null {
  if (raw === undefined) return null;
  try {
    return cursorSchema.parse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')));
  } catch {
    throw new AppError('VALIDATION', 'Invalid cursor');
  }
}

/** Postgres type the sort value is cast back to. */
export type SortType = 'float8' | 'int' | 'timestamptz';

export type Keyset = { expr: SQL; type: SortType; dir: 'asc' | 'desc' };

/** WHERE part: rows strictly after the cursor in (expr, id) order. */
export function afterCursor(k: Keyset, id: AnyColumn, cursor: Cursor | null): SQL {
  if (!cursor) return sql`true`;
  const op = sql.raw(k.dir === 'desc' ? '<' : '>');
  return sql`(${k.expr}, ${id}) ${op} (${cursor.v}::${sql.raw(k.type)}, ${cursor.id}::uuid)`;
}

/** ORDER BY part matching afterCursor. */
export function keysetOrder(k: Keyset, id: AnyColumn): SQL[] {
  const dir = sql.raw(k.dir);
  return [sql`${k.expr} ${dir}`, sql`${id} ${dir}`];
}

/** The sort value as exact Postgres text, for the next cursor. */
export const sortKeyText = (k: Keyset) => sql<string>`(${k.expr})::text`;

export const pageLimit = (limit: number | undefined) => limit ?? PAGE_SIZE;

/** Rows were fetched with limit + 1: trim and build nextCursor from the last kept row. */
export function toPage<R extends { id: string; sortKey: string }, T>(
  rows: R[],
  limit: number,
  map: (row: R) => T,
  at?: string,
): Paginated<T> {
  const more = rows.length > limit;
  const kept = more ? rows.slice(0, limit) : rows;
  const last = kept[kept.length - 1];
  const nextCursor = more && last ? encodeCursor({ v: last.sortKey, id: last.id, ...(at ? { at } : {}) }) : null;
  return { items: kept.map(map), nextCursor };
}
