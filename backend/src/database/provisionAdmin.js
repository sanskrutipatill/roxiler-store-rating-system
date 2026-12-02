const readline = require('readline');
const { validateRequiredEnv } = require('../config/env');
const db = require('../config/database');
const { createUserSchema } = require('../validators/schemas');
const { hashPassword } = require('../utils/password');
const { runMigrations } = require('./migrate');

function askQuestion(rl, promptText) {
  return new Promise((resolve) => {
    rl.question(promptText, (answer) => resolve(answer));
  });
}

async function provisionAdmin() {
  validateRequiredEnv();
  await runMigrations();

  let name = process.env.ADMIN_NAME;
  let email = process.env.ADMIN_EMAIL;
  let address = process.env.ADMIN_ADDRESS;
  let password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !address || !password) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    try {
      console.log('Provision Initial System Administrator Account');
      console.log('----------------------------------------------');
      if (!name) {
        name = await askQuestion(rl, 'Full Name (20-60 characters): ');
      }
      if (!email) {
        email = await askQuestion(rl, 'Email Address: ');
      }
      if (!address) {
        address = await askQuestion(rl, 'Address (max 400 characters): ');
      }
      if (!password) {
        password = await askQuestion(
          rl,
          'Password (8-16 chars, 1 uppercase, 1 special char): '
        );
      }
    } finally {
      rl.close();
    }
  }

  const parsed = createUserSchema.safeParse({
    name,
    email,
    address,
    password,
    role: 'SYSTEM_ADMIN',
  });

  if (!parsed.success) {
    console.error('Validation failed:');
    for (const issue of parsed.error.issues) {
      console.error(`- ${issue.path.join('.')}: ${issue.message}`);
    }
    await db.closePool();
    process.exit(1);
  }

  const valid = parsed.data;
  const existing = await db.query(
    'SELECT id, role FROM users WHERE email = $1',
    [valid.email]
  );

  if (existing.rows.length > 0) {
    console.log(
      `Account with email ${valid.email} already exists (id=${existing.rows[0].id}, role=${existing.rows[0].role}).`
    );
    await db.closePool();
    process.exit(0);
  }

  const passwordHash = await hashPassword(valid.password);
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, 'SYSTEM_ADMIN')
     RETURNING id, name, email, role, created_at`,
    [valid.name, valid.email, passwordHash, valid.address]
  );

  console.log('System Administrator provisioned successfully:', rows[0]);
  await db.closePool();
}

provisionAdmin().catch(async (err) => {
  console.error('Failed to provision administrator:', err.message);
  await db.closePool();
  process.exit(1);
});
