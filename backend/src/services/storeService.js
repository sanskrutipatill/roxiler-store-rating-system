const db = require('../config/database');
const AppError = require('../utils/AppError');
const {
  parsePagination,
  resolveSort,
  escapeIlike,
  buildPaginationMeta,
} = require('../utils/queryHelpers');

const DIRECTORY_SORT_COLUMNS = {
  name: 'name',
  address: 'address',
  averageRating: 'average_rating',
  userRating: 'user_rating',
  totalRatings: 'total_ratings',
  createdAt: 'created_at',
};

async function listStoresForUser(userId, queryParams) {
  const { page, limit, offset } = parsePagination(queryParams);
  const { sortBy, sortOrder, orderByClause } = resolveSort(
    queryParams.sortBy,
    queryParams.sortOrder,
    DIRECTORY_SORT_COLUMNS,
    'name'
  );

  const whereConditions = [];
  const havingConditions = [];
  const params = [userId];

  if (queryParams.search && queryParams.search.trim()) {
    const pattern = `%${escapeIlike(queryParams.search.trim())}%`;
    params.push(pattern);
    const idx = params.length;
    whereConditions.push(
      `(s.name ILIKE $${idx} ESCAPE '\\' OR s.address ILIKE $${idx} ESCAPE '\\')`
    );
  }

  if (queryParams.name && queryParams.name.trim()) {
    const pattern = `%${escapeIlike(queryParams.name.trim())}%`;
    params.push(pattern);
    whereConditions.push(`s.name ILIKE $${params.length} ESCAPE '\\'`);
  }

  if (queryParams.address && queryParams.address.trim()) {
    const pattern = `%${escapeIlike(queryParams.address.trim())}%`;
    params.push(pattern);
    whereConditions.push(`s.address ILIKE $${params.length} ESCAPE '\\'`);
  }

  if (queryParams.minRating !== undefined && queryParams.minRating !== '') {
    const minRating = Number(queryParams.minRating);
    if (Number.isFinite(minRating) && minRating >= 1 && minRating <= 5) {
      params.push(minRating);
      havingConditions.push(
        `COALESCE(AVG(r.rating), 0) >= $${params.length}`
      );
    }
  }

  if (queryParams.ratedFilter === 'rated') {
    havingConditions.push('MAX(ur.rating) IS NOT NULL');
  } else if (queryParams.ratedFilter === 'unrated') {
    havingConditions.push('MAX(ur.rating) IS NULL');
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
  const havingClause =
    havingConditions.length > 0
      ? `HAVING ${havingConditions.join(' AND ')}`
      : '';

  const baseCte = `
    WITH store_directory AS (
      SELECT
        s.id,
        s.name,
        s.email,
        s.address,
        COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0)::float AS average_rating,
        COUNT(r.id)::int AS total_ratings,
        MAX(ur.rating)::int AS user_rating,
        MAX(ur.updated_at) AS user_rated_at,
        s.created_at
      FROM stores s
      LEFT JOIN ratings r ON r.store_id = s.id
      LEFT JOIN ratings ur ON ur.store_id = s.id AND ur.user_id = $1
      ${whereClause}
      GROUP BY s.id
      ${havingClause}
    )
  `;

  const countResult = await db.query(
    `${baseCte} SELECT COUNT(*)::int AS total FROM store_directory`,
    params
  );
  const total = countResult.rows[0].total;

  const dataParams = [...params, limit, offset];
  const limitIdx = dataParams.length - 1;
  const offsetIdx = dataParams.length;

  const { rows } = await db.query(
    `${baseCte}
     SELECT *
     FROM store_directory
     ORDER BY ${orderByClause} NULLS LAST, id ASC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    dataParams
  );

  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      averageRating: row.average_rating,
      totalRatings: row.total_ratings,
      userRating: row.user_rating,
      userRatedAt: row.user_rated_at,
      createdAt: row.created_at,
    })),
    pagination: buildPaginationMeta(total, page, limit),
    sort: { sortBy, sortOrder },
  };
}

async function getStoreSummaryForUser(userId, storeId) {
  const { rows } = await db.query(
    `SELECT
      s.id,
      s.name,
      s.email,
      s.address,
      COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0)::float AS average_rating,
      COUNT(r.id)::int AS total_ratings,
      MAX(ur.rating)::int AS user_rating,
      MAX(ur.updated_at) AS user_rated_at
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     LEFT JOIN ratings ur ON ur.store_id = s.id AND ur.user_id = $1
     WHERE s.id = $2
     GROUP BY s.id`,
    [userId, storeId]
  );

  if (rows.length === 0) {
    throw new AppError('Store not found', 404, 'STORE_NOT_FOUND');
  }

  const row = rows[0];
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    averageRating: row.average_rating,
    totalRatings: row.total_ratings,
    userRating: row.user_rating,
    userRatedAt: row.user_rated_at,
  };
}

async function submitRating(userId, storeId, rating) {
  const storeCheck = await db.query('SELECT id FROM stores WHERE id = $1', [
    storeId,
  ]);
  if (storeCheck.rows.length === 0) {
    throw new AppError('Store not found', 404, 'STORE_NOT_FOUND');
  }

  const existing = await db.query(
    'SELECT id FROM ratings WHERE user_id = $1 AND store_id = $2',
    [userId, storeId]
  );
  if (existing.rows.length > 0) {
    throw new AppError(
      'You have already submitted a rating for this store. Please update your existing rating instead.',
      409,
      'RATING_ALREADY_EXISTS'
    );
  }

  await db.query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES ($1, $2, $3)`,
    [userId, storeId, rating]
  );

  return getStoreSummaryForUser(userId, storeId);
}

async function updateRating(userId, storeId, rating) {
  const storeCheck = await db.query('SELECT id FROM stores WHERE id = $1', [
    storeId,
  ]);
  if (storeCheck.rows.length === 0) {
    throw new AppError('Store not found', 404, 'STORE_NOT_FOUND');
  }

  const { rowCount } = await db.query(
    `UPDATE ratings
     SET rating = $1, updated_at = NOW()
     WHERE user_id = $2 AND store_id = $3`,
    [rating, userId, storeId]
  );

  if (rowCount === 0) {
    throw new AppError(
      'No existing rating found for this store. Please submit a new rating first.',
      404,
      'RATING_NOT_FOUND'
    );
  }

  return getStoreSummaryForUser(userId, storeId);
}

module.exports = {
  listStoresForUser,
  submitRating,
  updateRating,
};
