const AppError = require('../utils/AppError');
const { verifyAccessToken } = require('../utils/jwt');
const db = require('../config/database');

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(
        new AppError('Authentication token is required', 401, 'UNAUTHORIZED')
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(
        new AppError('Authentication token is required', 401, 'UNAUTHORIZED')
      );
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      return next(
        new AppError(
          'Invalid or expired authentication token',
          401,
          'INVALID_TOKEN'
        )
      );
    }

    const userId = Number.parseInt(decoded.sub, 10);
    if (!Number.isFinite(userId)) {
      return next(
        new AppError('Invalid authentication token payload', 401, 'INVALID_TOKEN')
      );
    }

    const { rows } = await db.query(
      'SELECT id, name, email, address, role, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (rows.length === 0) {
      return next(
        new AppError('User account no longer exists', 401, 'UNAUTHORIZED')
      );
    }

    req.user = rows[0];
    return next();
  } catch (err) {
    return next(err);
  }
}

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError('Authentication required', 401, 'UNAUTHORIZED')
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to perform this action',
          403,
          'FORBIDDEN'
        )
      );
    }

    return next();
  };
}

module.exports = {
  authenticate,
  authorize,
};
