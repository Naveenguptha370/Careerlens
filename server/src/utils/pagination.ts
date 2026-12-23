import { PaginationMeta } from './apiResponse.js';

export interface SortParams {
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

/**
 * Build standard pagination metadata for paginated API responses.
 */
export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const safeLimit = Math.max(1, limit);
  const safePage = Math.max(1, page);
  const totalPages = Math.max(1, Math.ceil(Math.max(0, total) / safeLimit));
  return {
    page: safePage,
    limit: safeLimit,
    total: Math.max(0, total),
    totalPages,
  };
}

/**
 * Parse and whitelist sortBy / sortOrder query parameters to prevent invalid Prisma orderBy fields.
 */
export function parseSortParams(
  query: Record<string, unknown>,
  allowedFields: readonly string[],
  defaultField = 'createdAt',
  defaultOrder: 'asc' | 'desc' = 'desc'
): SortParams {
  const rawField = typeof query.sortBy === 'string' ? query.sortBy.trim() : '';
  const sortBy = allowedFields.includes(rawField) ? rawField : defaultField;
  const rawOrder = typeof query.sortOrder === 'string' ? query.sortOrder.trim().toLowerCase() : '';
  const sortOrder: 'asc' | 'desc' = rawOrder === 'asc' || rawOrder === 'desc' ? rawOrder : defaultOrder;
  return { sortBy, sortOrder };
}
