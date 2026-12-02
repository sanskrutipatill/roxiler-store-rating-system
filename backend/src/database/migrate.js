const fs = require('fs');
const path = require('path');
const { validateRequiredEnv } = require('../config/env');
const db = require('../config/database');

async function runMigrations(targetPool = null) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const pool = targetPool || db.getPool();
  if (typeof pool.exec === 'function') {
    await pool.exec(sql);
  } else {
    await pool.query(sql);
  }
}

if (require.main === module) {
  (async () => {
    try {
      validateRequiredEnv();
      await runMigrations();
      console.log('Database schema migrations applied successfully.');
      await db.closePool();
      process.exit(0);
    } catch (err) {
      console.error('Failed to apply database migrations:', err.message);
      await db.closePool();
      process.exit(1);
    }
  })();
}

module.exports = { runMigrations };
