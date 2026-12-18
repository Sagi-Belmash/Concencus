import { z } from 'zod';

export const categorySchema = z.object({
  id: z.number().int().positive(),
  slug: z.string(),
  name: z.string(),
});
export type Category = z.infer<typeof categorySchema>;

/** GET /categories */
export const categoriesResponseSchema = z.object({ items: z.array(categorySchema) });
export type CategoriesResponse = z.infer<typeof categoriesResponseSchema>;
