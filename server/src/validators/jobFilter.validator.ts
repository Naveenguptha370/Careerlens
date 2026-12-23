import { z } from 'zod';

export const jobFilterQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  remoteOnly: z.coerce.boolean().optional(),
  minSalary: z.coerce.number().int().min(0).max(1_000_000).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['createdAt', 'title', 'company']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
