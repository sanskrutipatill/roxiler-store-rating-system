const dotenv = require('dotenv');

dotenv.config();

const parseOrigins = (value) => {
  if (!value) {
    return ['http://localhost:5173'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL || '',
  databaseSsl:
    process.env.DATABASE_SSL === 'true' ||
    (process.env.NODE_ENV === 'production' && process.env.DATABASE_SSL !== 'false'),
  useLocalPg:
    process.env.USE_LOCAL_PG === 'true' && process.env.NODE_ENV !== 'production',
  pgliteDataDir: process.env.PGLITE_DATA_DIR || './.local-pgdata',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
};

function validateRequiredEnv() {
  const missing = [];
  if (!env.useLocalPg && !env.databaseUrl) missing.push('DATABASE_URL');
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    missing.push('JWT_SECRET (minimum 16 characters)');
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing or invalid required environment variables: ${missing.join(', ')}`
    );
  }
}

module.exports = { env, validateRequiredEnv };
