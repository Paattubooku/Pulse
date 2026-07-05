/**
 * Pagination helpers used across all list endpoints.
 */

export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

export function parsePagination(url: URL): PaginationParams {
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
  const limit = Math.min(
    100,
    Math.max(1, parseInt(url.searchParams.get("limit") || "50", 10))
  );
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export function paginationMeta(
  total: number,
  params: PaginationParams
): Record<string, unknown> {
  return {
    page: params.page,
    limit: params.limit,
    total,
    totalPages: Math.ceil(total / params.limit),
    hasNext: params.page * params.limit < total,
    hasPrev: params.page > 1,
  };
}
