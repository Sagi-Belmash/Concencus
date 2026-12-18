import { categories, type Db } from '@consensus/db';
import type { CategoriesResponse } from '@consensus/shared';
import { asc } from 'drizzle-orm';

/** GET /categories */
export async function listCategories(db: Db): Promise<CategoriesResponse> {
  const items = await db
    .select({ id: categories.id, slug: categories.slug, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.id));
  return { items };
}
