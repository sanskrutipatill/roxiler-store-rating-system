function parsePagination(queryParams = {}) {
  const rawPage = Number.parseInt(queryParams.page, 10);
  const rawLimit = Number.parseInt(queryParams.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 10;
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

function resolveSort(sortBy, sortOrder, allowedSortMap, defaultKey) {
  const safeKey =
    sortBy && Object.prototype.hasOwnProperty.call(allowedSortMap, sortBy)
      ? sortBy
      : defaultKey;
  const column = allowedSortMap[safeKey];
  const direction =
    String(sortOrder || '').toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  return {
    sortBy: safeKey,
    sortOrder: direction.toLowerCase(),
    orderByClause: `${column} ${direction}`,
  };
}

function escapeIlike(value) {
  return String(value).replace(/[\\%_]/g, '\\$&');
}

function buildPaginationMeta(total, page, limit) {
  const totalCount = Number(total) || 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  return {
    total: totalCount,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

module.exports = {
  parsePagination,
  resolveSort,
  escapeIlike,
  buildPaginationMeta,
};
