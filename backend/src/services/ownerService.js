const db = require('../config/database');
const AppError = require('../utils/AppError');
const {
  parsePagination,
  resolveSort,
  escapeIlike,
  buildPaginationMeta,
} = require('../utils/queryHelpers');

const OWNER_RATING_SORT_COLUMNS = {
  userName: 'u.name',
  userEmail: 'u.email',
  rating: 'r.rating',
  updatedAt: 'r.updated_at',
};

async function getOwnerDashboard(ownerId, queryParams) {
  const { page, limit, offset } = parsePagination(queryParams);
  const { sortBy, sortOrder, orderByClause } = resolveSort(
    queryParams.sortBy,
    queryParams.sortOrder,
    OWNER_RATING_SORT_COLUMNS,
    'updatedAt'
  );

  const storesRes = await db.query(
    `SELECT
      s.id,
      s.name,
      s.email,
      s.address,
      COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0)::float AS average_rating,
      COUNT(r.id)::int AS total_ratings
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE s.owner_id = $1
     GROUP BY s.id
     ORDER BY s.name ASC`,
    [ownerId]
  );

  const stores = storesRes.rows.map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    address: s.address,
    averageRating: s.average_rating,
    totalRatings: s.total_ratings,
  }));

  if (stores.length === 0) {
    return {
      stores: [],
      selectedStore: null,
      ratings: [],
      ratingDistribution: [5, 4, 3, 2, 1].map((star) => ({
        rating: star,
        count: 0,
      })),
      pagination: buildPaginationMeta(0, page, limit),
      sort: { sortBy, sortOrder },
    };
  }

  let selectedStore = stores[0];
  if (queryParams.storeId !== undefined && queryParams.storeId !== '') {
    const requestedStoreId = Number.parseInt(queryParams.storeId, 10);
    const match = stores.find((s) => s.id === requestedStoreId);
    if (!match) {
      throw new AppError(
        'Store not found or you do not have permission to access it',
        403,
        'STORE_ACCESS_DENIED'
      );
    }
    selectedStore = match;
  }

  const distRes = await db.query(
    `SELECT rating, COUNT(*)::int AS count
     FROM ratings
     WHERE store_id = $1
     GROUP BY rating`,
    [selectedStore.id]
  );
  const distMap = new Map(distRes.rows.map((r) => [Number(r.rating), r.count]));
  const ratingDistribution = [5, 4, 3, 2, 1].map((star) => ({
    rating: star,
    count: distMap.get(star) || 0,
  }));

  const conditions = ['r.store_id = $1'];
  const params = [selectedStore.id];

  if (queryParams.search && queryParams.search.trim()) {
    const pattern = `%${escapeIlike(queryParams.search.trim())}%`;
    params.push(pattern);
    const idx = params.length;
    conditions.push(
      `(u.name ILIKE $${idx} ESCAPE '\\' OR u.email ILIKE $${idx} ESCAPE '\\' OR u.address ILIKE $${idx} ESCAPE '\\')`
    );
  }

  if (queryParams.rating !== undefined && queryParams.rating !== '') {
    const exactRating = Number.parseInt(queryParams.rating, 10);
    if (Number.isInteger(exactRating) && exactRating >= 1 && exactRating <= 5) {
      params.push(exactRating);
      conditions.push(`r.rating = $${params.length}`);
    }
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM ratings r
     INNER JOIN users u ON u.id = r.user_id
     ${whereClause}`,
    params
  );
  const total = countRes.rows[0].total;

  const dataParams = [...params, limit, offset];
  const limitIdx = dataParams.length - 1;
  const offsetIdx = dataParams.length;

  const { rows } = await db.query(
    `SELECT
      r.id,
      r.rating,
      r.created_at,
      r.updated_at,
      u.id AS user_id,
      u.name AS user_name,
      u.email AS user_email,
      u.address AS user_address
     FROM ratings r
     INNER JOIN users u ON u.id = r.user_id
     ${whereClause}
     ORDER BY ${orderByClause}, r.id ASC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    dataParams
  );

  return {
    stores,
    selectedStore,
    ratingDistribution,
    ratings: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      userId: r.user_id,
      userName: r.user_name,
      userEmail: r.user_email,
      userAddress: r.user_address,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
    pagination: buildPaginationMeta(total, page, limit),
    sort: { sortBy, sortOrder },
  };
}

module.exports = {
  getOwnerDashboard,
};
