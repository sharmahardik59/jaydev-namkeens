export const DEFAULT_PAGE_SIZE = 20;

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export function paginateAndFilter<T>(
  allItems: T[],
  query: string,
  matcher: (item: T, normalizedQuery: string) => boolean,
  page: number = 1,
  pageSize: number = DEFAULT_PAGE_SIZE
): PaginatedResult<T> {
  const normalized = query.trim().toLowerCase();
  const filtered = normalized
    ? allItems.filter((item) => matcher(item, normalized))
    : allItems;

  const safePageSize = Math.max(1, pageSize);
  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * safePageSize;

  return {
    items: filtered.slice(start, start + safePageSize),
    totalCount,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1,
  };
}
