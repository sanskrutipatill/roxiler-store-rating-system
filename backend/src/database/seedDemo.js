const { env, validateRequiredEnv } = require('../config/env');
const db = require('../config/database');
const { hashPassword } = require('../utils/password');
const { runMigrations } = require('./migrate');

async function seedDemo() {
  if (env.nodeEnv === 'production' && !process.argv.includes('--force')) {
    console.error(
      'Refusing to run demo seeder in production without --force flag.'
    );
    process.exit(1);
  }

  const demoPassword = process.env.DEMO_PASSWORD;
  if (!demoPassword) {
    console.error(
      'Set DEMO_PASSWORD environment variable (8-16 chars, 1 uppercase, 1 special char) before running seedDemo.'
    );
    process.exit(1);
  }

  validateRequiredEnv();
  await runMigrations();

  const passwordHash = await hashPassword(demoPassword);

  const usersToSeed = [
    {
      name: 'System Platform Administrator',
      email: 'admin@storepulse.local',
      address: '100 Enterprise Way, Suite 400, Austin, TX 78701',
      role: 'SYSTEM_ADMIN',
    },
    {
      name: 'Elena Rostova Store Director',
      email: 'elena.owner@storepulse.local',
      address: '420 Market Street, San Francisco, CA 94105',
      role: 'STORE_OWNER',
    },
    {
      name: 'Marcus Vance Retail Partner',
      email: 'marcus.owner@storepulse.local',
      address: '880 Pine Avenue, Seattle, WA 98101',
      role: 'STORE_OWNER',
    },
    {
      name: 'Priya Nair Regular Customer',
      email: 'priya.user@storepulse.local',
      address: '145 Oakridge Lane, Denver, CO 80202',
      role: 'NORMAL_USER',
    },
    {
      name: 'Daniel Brooks Regular Member',
      email: 'daniel.user@storepulse.local',
      address: '712 Elm Boulevard, Chicago, IL 60611',
      role: 'NORMAL_USER',
    },
  ];

  const userIds = {};
  for (const u of usersToSeed) {
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [
      u.email,
    ]);
    if (existing.rows.length > 0) {
      userIds[u.email] = existing.rows[0].id;
    } else {
      const res = await db.query(
        `INSERT INTO users (name, email, password_hash, address, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [u.name, u.email, passwordHash, u.address, u.role]
      );
      userIds[u.email] = res.rows[0].id;
    }
  }

  const storesToSeed = [
    {
      name: 'Northgate Specialty Market',
      email: 'contact@northgatemarket.local',
      address: '420 Market Street, Ground Floor, San Francisco, CA 94105',
      ownerEmail: 'elena.owner@storepulse.local',
    },
    {
      name: 'Harborview Roasters & Pantry',
      email: 'hello@harborviewroasters.local',
      address: '880 Pine Avenue, Suite 12, Seattle, WA 98101',
      ownerEmail: 'marcus.owner@storepulse.local',
    },
    {
      name: 'Bayfront Organic Grocers Co',
      email: 'support@bayfrontorganic.local',
      address: '195 Embarcadero Plaza, San Francisco, CA 94111',
      ownerEmail: 'elena.owner@storepulse.local',
    },
  ];

  const storeIds = {};
  for (const s of storesToSeed) {
    const existing = await db.query('SELECT id FROM stores WHERE email = $1', [
      s.email,
    ]);
    if (existing.rows.length > 0) {
      storeIds[s.email] = existing.rows[0].id;
    } else {
      const res = await db.query(
        `INSERT INTO stores (name, email, address, owner_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [s.name, s.email, s.address, userIds[s.ownerEmail]]
      );
      storeIds[s.email] = res.rows[0].id;
    }
  }

  const ratingsToSeed = [
    {
      userEmail: 'priya.user@storepulse.local',
      storeEmail: 'contact@northgatemarket.local',
      rating: 5,
    },
    {
      userEmail: 'daniel.user@storepulse.local',
      storeEmail: 'contact@northgatemarket.local',
      rating: 4,
    },
    {
      userEmail: 'priya.user@storepulse.local',
      storeEmail: 'hello@harborviewroasters.local',
      rating: 4,
    },
  ];

  for (const r of ratingsToSeed) {
    await db.query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, store_id) DO NOTHING`,
      [userIds[r.userEmail], storeIds[r.storeEmail], r.rating]
    );
  }

  console.log('Demo seed completed successfully.');
  await db.closePool();
}

seedDemo().catch(async (err) => {
  console.error('Demo seed failed:', err);
  await db.closePool();
  process.exit(1);
});
