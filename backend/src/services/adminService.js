const db = require('../config/database');
const AppError = require('../utils/AppError');
const { hashPassword } = require('../utils/password');
const {
  parsePagination,
  resolveSort,
  escapeIlike,
  buildPaginationMeta,
} = require('../utils/queryHelpers');

const USER_SORT_COLUMNS = {
  name: 'u.name',
  email: 'u.email',
  address: 'u.address',
  role: 'u.role',
  createdAt: 'u.created_at',
};

const STORE_SORT_COLUMNS = {
  name: 's.name',
  email: 's.email',
  address: 's.address',
  averageRating: 'average_rating',
  totalRatings: 'total_ratings',
  createdAt: 's.created_at',
};

async function getDashboardStats() {
  const [usersRes, storesRes, ratingsRes] = await Promise.all([
    db.query('SELECT COUNT(*)::int AS count FROM users'),
    db.query('SELECT COUNT(*)::int AS count FROM stores'),
    db.query('SELECT COUNT(*)::int AS count FROM ratings'),
  ]);

  return {
    totalUsers: usersRes.rows[0].count,
    totalStores: storesRes.rows[0].count,
    totalRatings: ratingsRes.rows[0].count,
  };
}

async function listUsers(queryParams) {
  const { page, limit, offset } = parsePagination(queryParams);
  const { sortBy, sortOrder, orderByClause } = resolveSort(
    queryParams.sortBy,
    queryParams.sortOrder,
    USER_SORT_COLUMNS,
    'createdAt'
  );

  const conditions = [];
  const params = [];

  if (queryParams.search && queryParams.search.trim()) {
    const pattern = `%${escapeIlike(queryParams.search.trim())}%`;
    params.push(pattern);
    const idx = params.length;
    conditions.push(
      `(u.name ILIKE $${idx} ESCAPE '\\' OR u.email ILIKE $${idx} ESCAPE '\\' OR u.address ILIKE $${idx} ESCAPE '\\')`
    );
  }

  if (
    queryParams.role &&
    ['SYSTEM_ADMIN', 'NORMAL_USER', 'STORE_OWNER'].includes(queryParams.role)
  ) {
    params.push(queryParams.role);
    conditions.push(`u.role = $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `SELECT COUNT(*)::int AS total FROM users u ${whereClause}`;
  const countResult = await db.query(countSql, params);
  const total = countResult.rows[0].total;

  const dataParams = [...params, limit, offset];
  const limitIdx = dataParams.length - 1;
  const offsetIdx = dataParams.length;

  const dataSql = `
    SELECT
      u.id,
      u.name,
      u.email,
      u.address,
      u.role,
      u.created_at,
      u.updated_at,
      COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0)::float AS store_average_rating,
      COUNT(DISTINCT s.id)::int AS owned_stores_count
    FROM users u
    LEFT JOIN stores s ON s.owner_id = u.id
    LEFT JOIN ratings r ON r.store_id = s.id
    ${whereClause}
    GROUP BY u.id
    ORDER BY ${orderByClause}, u.id ASC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `;

  const { rows } = await db.query(dataSql, dataParams);

  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      role: row.role,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      ownedStoresCount: row.owned_stores_count,
      storeAverageRating:
        row.role === 'STORE_OWNER' ? row.store_average_rating : null,
    })),
    pagination: buildPaginationMeta(total, page, limit),
    sort: { sortBy, sortOrder },
  };
}

async function getUserDetails(userId) {
  const { rows } = await db.query(
    `SELECT id, name, email, address, role, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const user = rows[0];
  let ownedStores = [];

  if (user.role === 'STORE_OWNER') {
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
      [userId]
    );
    ownedStores = storesRes.rows.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      address: s.address,
      averageRating: s.average_rating,
      totalRatings: s.total_ratings,
    }));
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    address: user.address,
    role: user.role,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
    ownedStores,
  };
}

async function createUser({ name, email, address, password, role }) {
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [
    email,
  ]);
  if (existing.rows.length > 0) {
    throw new AppError(
      'A user with this email address already exists',
      409,
      'EMAIL_EXISTS'
    );
  }

  const passwordHash = await hashPassword(password);
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, address, role, created_at, updated_at`,
    [name, email, passwordHash, address, role]
  );

  const row = rows[0];
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function deleteUser(userId, requestingAdminId) {
  if (Number(userId) === Number(requestingAdminId)) {
    throw new AppError(
      'You cannot delete your own administrator account',
      400,
      'SELF_DELETE_FORBIDDEN'
    );
  }

  const existing = await db.query(
    'SELECT id, role FROM users WHERE id = $1',
    [userId]
  );
  if (existing.rows.length === 0) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (existing.rows[0].role === 'STORE_OWNER') {
    const owned = await db.query(
      'SELECT COUNT(*)::int AS count FROM stores WHERE owner_id = $1',
      [userId]
    );
    if (owned.rows[0].count > 0) {
      throw new AppError(
        'Cannot delete a store owner who still owns registered stores. Delete or reassign their stores first.',
        409,
        'OWNER_HAS_STORES'
      );
    }
  }

  await db.query('DELETE FROM users WHERE id = $1', [userId]);
}

async function listStores(queryParams) {
  const { page, limit, offset } = parsePagination(queryParams);
  const { sortBy, sortOrder, orderByClause } = resolveSort(
    queryParams.sortBy,
    queryParams.sortOrder,
    STORE_SORT_COLUMNS,
    'createdAt'
  );

  const whereConditions = [];
  const havingConditions = [];
  const params = [];

  if (queryParams.search && queryParams.search.trim()) {
    const pattern = `%${escapeIlike(queryParams.search.trim())}%`;
    params.push(pattern);
    const idx = params.length;
    whereConditions.push(
      `(s.name ILIKE $${idx} ESCAPE '\\' OR s.email ILIKE $${idx} ESCAPE '\\' OR s.address ILIKE $${idx} ESCAPE '\\' OR u.name ILIKE $${idx} ESCAPE '\\')`
    );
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

  if (queryParams.ratingStatus === 'rated') {
    havingConditions.push('COUNT(r.id) > 0');
  } else if (queryParams.ratingStatus === 'unrated') {
    havingConditions.push('COUNT(r.id) = 0');
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
  const havingClause =
    havingConditions.length > 0
      ? `HAVING ${havingConditions.join(' AND ')}`
      : '';

  const baseCte = `
    WITH store_metrics AS (
      SELECT
        s.id,
        s.name,
        s.email,
        s.address,
        s.owner_id,
        u.name AS owner_name,
        u.email AS owner_email,
        COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0)::float AS average_rating,
        COUNT(r.id)::int AS total_ratings,
        s.created_at,
        s.updated_at
      FROM stores s
      INNER JOIN users u ON u.id = s.owner_id
      LEFT JOIN ratings r ON r.store_id = s.id
      ${whereClause}
      GROUP BY s.id, u.name, u.email
      ${havingClause}
    )
  `;

  const countResult = await db.query(
    `${baseCte} SELECT COUNT(*)::int AS total FROM store_metrics`,
    params
  );
  const total = countResult.rows[0].total;

  const dataParams = [...params, limit, offset];
  const limitIdx = dataParams.length - 1;
  const offsetIdx = dataParams.length;

  const dataOrderBy = orderByClause.replace(/^s\./, '');
  const { rows } = await db.query(
    `${baseCte}
     SELECT *
     FROM store_metrics
     ORDER BY ${dataOrderBy}, id ASC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    dataParams
  );

  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      ownerId: row.owner_id,
      ownerName: row.owner_name,
      ownerEmail: row.owner_email,
      averageRating: row.average_rating,
      totalRatings: row.total_ratings,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    pagination: buildPaginationMeta(total, page, limit),
    sort: { sortBy, sortOrder },
  };
}

async function getStoreDetails(storeId) {
  const { rows } = await db.query(
    `SELECT
      s.id,
      s.name,
      s.email,
      s.address,
      s.owner_id,
      u.name AS owner_name,
      u.email AS owner_email,
      COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0)::float AS average_rating,
      COUNT(r.id)::int AS total_ratings,
      s.created_at,
      s.updated_at
     FROM stores s
     INNER JOIN users u ON u.id = s.owner_id
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE s.id = $1
     GROUP BY s.id, u.name, u.email`,
    [storeId]
  );

  if (rows.length === 0) {
    throw new AppError('Store not found', 404, 'STORE_NOT_FOUND');
  }

  const store = rows[0];
  const ratingsRes = await db.query(
    `SELECT
      r.id,
      r.rating,
      r.created_at,
      r.updated_at,
      u.id AS user_id,
      u.name AS user_name,
      u.email AS user_email
     FROM ratings r
     INNER JOIN users u ON u.id = r.user_id
     WHERE r.store_id = $1
     ORDER BY r.updated_at DESC`,
    [storeId]
  );

  return {
    id: store.id,
    name: store.name,
    email: store.email,
    address: store.address,
    ownerId: store.owner_id,
    ownerName: store.owner_name,
    ownerEmail: store.owner_email,
    averageRating: store.average_rating,
    totalRatings: store.total_ratings,
    createdAt: store.created_at,
    updatedAt: store.updated_at,
    ratings: ratingsRes.rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      userId: r.user_id,
      userName: r.user_name,
      userEmail: r.user_email,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
  };
}

async function listStoreOwners() {
  const { rows } = await db.query(
    `SELECT id, name, email
     FROM users
     WHERE role = 'STORE_OWNER'
     ORDER BY name ASC`
  );
  return rows;
}

async function createStore({ name, email, address, ownerId }) {
  const ownerRes = await db.query(
    'SELECT id, role, name, email FROM users WHERE id = $1',
    [ownerId]
  );
  if (ownerRes.rows.length === 0) {
    throw new AppError(
      'Selected store owner does not exist',
      404,
      'OWNER_NOT_FOUND'
    );
  }
  if (ownerRes.rows[0].role !== 'STORE_OWNER') {
    throw new AppError(
      'Selected user must have the Store Owner role',
      400,
      'INVALID_STORE_OWNER'
    );
  }

  const existing = await db.query('SELECT id FROM stores WHERE email = $1', [
    email,
  ]);
  if (existing.rows.length > 0) {
    throw new AppError(
      'A store with this email address already exists',
      409,
      'EMAIL_EXISTS'
    );
  }

  const { rows } = await db.query(
    `INSERT INTO stores (name, email, address, owner_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, address, owner_id, created_at, updated_at`,
    [name, email, address, ownerId]
  );

  const row = rows[0];
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    ownerId: row.owner_id,
    ownerName: ownerRes.rows[0].name,
    ownerEmail: ownerRes.rows[0].email,
    averageRating: 0,
    totalRatings: 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function deleteStore(storeId) {
  const { rowCount } = await db.query('DELETE FROM stores WHERE id = $1', [
    storeId,
  ]);
  if (rowCount === 0) {
    throw new AppError('Store not found', 404, 'STORE_NOT_FOUND');
  }
}

module.exports = {
  getDashboardStats,
  listUsers,
  getUserDetails,
  createUser,
  deleteUser,
  listStores,
  getStoreDetails,
  listStoreOwners,
  createStore,
  deleteStore,
};
