const AppError = require('../utils/AppError');
const { env } = require('../config/env');

function notFoundHandler(req, _res, next) {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.originalUrl}`,
      404,
      'NOT_FOUND'
    )
  );
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let details = err.details || null;

  // Handle PostgreSQL constraint errors safely without leaking internals
  if (err.code === '23505') {
    statusCode = 409;
    code = 'CONFLICT';
    if (String(err.constraint || '').includes('email')) {
      message = 'An account or store with this email already exists';
    } else if (String(err.constraint || '').includes('uq_ratings_user_store')) {
      message = 'You have already submitted a rating for this store';
    } else {
      message = 'A record with these details already exists';
    }
  } else if (err.code === '23503') {
    statusCode = 409;
    code = 'FOREIGN_KEY_VIOLATION';
    message = 'Referenced record does not exist or is in use by another entity';
  } else if (err.code === '23514') {
    statusCode = 400;
    code = 'CONSTRAINT_VIOLATION';
    message = 'Submitted values do not meet data validation requirements';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON request body';
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[Error]', err);
    if (env.nodeEnv === 'production') {
      message = 'Internal server error';
      details = null;
    }
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
