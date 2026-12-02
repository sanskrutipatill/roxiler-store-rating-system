const path = require('path');
const { Pool } = require('pg');
const { env } = require('./env');

let activePool = null;

function createLocalPglitePool() {
  const { PGlite } = require('@electric-sql/pglite');
  const dataDir = path.resolve(process.cwd(), env.pgliteDataDir);
  const pgInstance = new PGlite(dataDir);
  return {
    query: (text, params) => pgInstance.query(text, params),
    exec: (sql) => pgInstance.exec(sql),
    connect: async () => ({
      query: (text, params) => pgInstance.query(text, params),
      release: () => {},
    }),
    end: () => pgInstance.close(),
  };
}

function createPgPool() {
  if (env.useLocalPg) {
    return createLocalPglitePool();
  }

  const poolConfig = {
    connectionString: env.databaseUrl,
    max: 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  };

  if (env.databaseSsl) {
    poolConfig.ssl = { rejectUnauthorized: false };
  }

  return new Pool(poolConfig);
}

function getPool() {
  if (!activePool) {
    activePool = createPgPool();
  }
  return activePool;
}

function setPool(customPool) {
  activePool = customPool;
}

async function query(text, params = []) {
  return getPool().query(text, params);
}

async function withTransaction(callback) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function closePool() {
  if (activePool && typeof activePool.end === 'function') {
    await activePool.end();
    activePool = null;
  }
}

module.exports = {
  getPool,
  setPool,
  query,
  withTransaction,
  closePool,
};
