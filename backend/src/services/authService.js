const db = require('../config/database');
const AppError = require('../utils/AppError');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signAccessToken } = require('../utils/jwt');

function sanitizeUser(row) {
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

async function registerNormalUser({ name, email, address, password }) {
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [
    email,
  ]);
  if (existing.rows.length > 0) {
    throw new AppError(
      'An account with this email address already exists',
      409,
      'EMAIL_EXISTS'
    );
  }

  const passwordHash = await hashPassword(password);
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, 'NORMAL_USER')
     RETURNING id, name, email, address, role, created_at, updated_at`,
    [name, email, passwordHash, address]
  );

  const user = sanitizeUser(rows[0]);
  const token = signAccessToken(user);

  return { user, token };
}

async function login({ email, password }) {
  const { rows } = await db.query(
    `SELECT id, name, email, password_hash, address, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  if (rows.length === 0) {
    throw new AppError(
      'Invalid email address or password',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const row = rows[0];
  const isValid = await verifyPassword(password, row.password_hash);
  if (!isValid) {
    throw new AppError(
      'Invalid email address or password',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const user = sanitizeUser(row);
  const token = signAccessToken(user);

  return { user, token };
}

async function getProfile(userId) {
  const { rows } = await db.query(
    `SELECT id, name, email, address, role, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  return sanitizeUser(rows[0]);
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const { rows } = await db.query(
    'SELECT id, password_hash FROM users WHERE id = $1',
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const isCurrentValid = await verifyPassword(
    currentPassword,
    rows[0].password_hash
  );
  if (!isCurrentValid) {
    throw new AppError(
      'Current password is incorrect',
      400,
      'INCORRECT_CURRENT_PASSWORD'
    );
  }

  const newHash = await hashPassword(newPassword);
  await db.query(
    'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
    [newHash, userId]
  );
}

module.exports = {
  registerNormalUser,
  login,
  getProfile,
  changePassword,
};
