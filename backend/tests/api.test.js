const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { PGlite } = require('@electric-sql/pglite');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_integration_tests_32chars';
process.env.CORS_ORIGIN = 'http://localhost:5173';

const db = require('../src/config/database');
const { runMigrations } = require('../src/database/migrate');
const { hashPassword } = require('../src/utils/password');
const createApp = require('../src/app');

function createPgliteAdapter(pgInstance) {
  return {
    query: (text, params) => pgInstance.query(text, params),
    connect: async () => ({
      query: (text, params) => pgInstance.query(text, params),
      release: () => {},
    }),
    end: () => pgInstance.close(),
  };
}

describe('Store Rating Management System API Integration Tests', () => {
  let pglite;
  let app;
  let adminToken;
  let owner1Token;
  let owner2Token;
  let user1Token;
  let user2Token;
  let owner1Id;
  let owner2Id;
  let store1Id;
  let store2Id;

  const VALID_PASS = 'Secure@123';

  before(async () => {
    pglite = new PGlite();
    const adapter = createPgliteAdapter(pglite);
    db.setPool(adapter);
    // Execute schema line-by-line via pglite.exec for multi-statement SQL
    const fs = require('node:fs');
    const path = require('node:path');
    const schemaSql = fs.readFileSync(
      path.join(__dirname, '../src/database/schema.sql'),
      'utf8'
    );
    await pglite.exec(schemaSql);

    // Provision initial system admin directly in test DB
    const adminHash = await hashPassword(VALID_PASS);
    await db.query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, 'SYSTEM_ADMIN')`,
      [
        'Primary System Administrator',
        'admin@test.local',
        adminHash,
        '100 Admin Plaza, Austin, TX',
      ]
    );

    app = createApp();
  });

  after(async () => {
    await db.closePool();
  });

  it('GET /api/health returns connected status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('rejects registration with invalid validation fields', async () => {
    const shortNameRes = await request(app).post('/api/auth/register').send({
      name: 'Short Name',
      email: 'bad@test.local',
      address: '123 Main St',
      password: VALID_PASS,
    });
    assert.equal(shortNameRes.status, 400);
    assert.equal(shortNameRes.body.error.code, 'VALIDATION_ERROR');

    const weakPassRes = await request(app).post('/api/auth/register').send({
      name: 'Valid Long Customer Name Here',
      email: 'weak@test.local',
      address: '123 Main St',
      password: 'lowercaseonly',
    });
    assert.equal(weakPassRes.status, 400);

    const longAddrRes = await request(app).post('/api/auth/register').send({
      name: 'Valid Long Customer Name Here',
      email: 'longaddr@test.local',
      address: 'A'.repeat(401),
      password: VALID_PASS,
    });
    assert.equal(longAddrRes.status, 400);
  });

  it('registers normal users and never exposes password_hash or allows role escalation', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Henderson Normal User',
      email: 'ALICE@test.local',
      address: '221B Baker Street, London',
      password: VALID_PASS,
      role: 'SYSTEM_ADMIN', // should be ignored
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.email, 'alice@test.local');
    assert.equal(res.body.data.user.role, 'NORMAL_USER');
    assert.equal(res.body.data.user.password_hash, undefined);
    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.ok(res.body.data.token);
    user1Token = res.body.data.token;

    // Duplicate email rejected
    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate Account Name',
      email: 'alice@test.local',
      address: '500 Elm St',
      password: VALID_PASS,
    });
    assert.equal(dupRes.status, 409);

    // Register second normal user
    const res2 = await request(app).post('/api/auth/register').send({
      name: 'Bob Montgomery Normal User',
      email: 'bob@test.local',
      address: '742 Evergreen Terrace',
      password: VALID_PASS,
    });
    assert.equal(res2.status, 201);
    user2Token = res2.body.data.token;
  });

  it('logs in admin and enforces server-side RBAC on protected routes', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@test.local',
      password: VALID_PASS,
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.data.user.role, 'SYSTEM_ADMIN');
    adminToken = loginRes.body.data.token;

    // Unauthenticated blocked
    const unauth = await request(app).get('/api/admin/stats');
    assert.equal(unauth.status, 401);

    // Normal user blocked from admin & owner routes
    const userToAdmin = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${user1Token}`);
    assert.equal(userToAdmin.status, 403);

    const userToOwner = await request(app)
      .get('/api/owner/dashboard')
      .set('Authorization', `Bearer ${user1Token}`);
    assert.equal(userToOwner.status, 403);
  });

  it('allows admin to create store owners, stores, and read real stats', async () => {
    const o1 = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Charlie Store Owner Account',
        email: 'owner1@test.local',
        address: '10 Commerce Rd',
        password: VALID_PASS,
        role: 'STORE_OWNER',
      });
    assert.equal(o1.status, 201);
    owner1Id = o1.body.data.user.id;

    const o2 = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Diana Secondary Store Owner',
        email: 'owner2@test.local',
        address: '20 Commerce Rd',
        password: VALID_PASS,
        role: 'STORE_OWNER',
      });
    assert.equal(o2.status, 201);
    owner2Id = o2.body.data.user.id;

    // Reject creating store with non-STORE_OWNER
    const invalidStore = await request(app)
      .post('/api/admin/stores')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Invalid Owner Test Storefront',
        email: 'badstore@test.local',
        address: '99 Nowhere Ave',
        ownerId: 1, // SYSTEM_ADMIN
      });
    assert.equal(invalidStore.status, 400);

    // Create two valid stores
    const s1 = await request(app)
      .post('/api/admin/stores')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Alpha Artisanal Coffee House',
        email: 'alpha@stores.local',
        address: '101 Broadway, New York, NY',
        ownerId: owner1Id,
      });
    assert.equal(s1.status, 201);
    store1Id = s1.body.data.store.id;

    const s2 = await request(app)
      .post('/api/admin/stores')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Zenith Bookshop & Stationery',
        email: 'zenith@stores.local',
        address: '550 Market St, San Francisco, CA',
        ownerId: owner2Id,
      });
    assert.equal(s2.status, 201);
    store2Id = s2.body.data.store.id;

    const stats = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(stats.status, 200);
    assert.equal(stats.body.data.totalUsers, 5);
    assert.equal(stats.body.data.totalStores, 2);
    assert.equal(stats.body.data.totalRatings, 0);
  });

  it('supports normal user store search, submitting ratings, preventing duplicates, and updating ratings', async () => {
    // Search by address
    const searchRes = await request(app)
      .get('/api/stores?address=Broadway&sortBy=name&sortOrder=asc')
      .set('Authorization', `Bearer ${user1Token}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.items.length, 1);
    assert.equal(searchRes.body.data.items[0].name, 'Alpha Artisanal Coffee House');

    // Reject invalid rating
    const badRating = await request(app)
      .post(`/api/stores/${store1Id}/ratings`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ rating: 6 });
    assert.equal(badRating.status, 400);

    // User 1 submits rating 5 for store 1
    const r1 = await request(app)
      .post(`/api/stores/${store1Id}/ratings`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ rating: 5 });
    assert.equal(r1.status, 201);
    assert.equal(r1.body.data.store.averageRating, 5);
    assert.equal(r1.body.data.store.userRating, 5);

    // Prevent duplicate POST
    const dupPost = await request(app)
      .post(`/api/stores/${store1Id}/ratings`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ rating: 3 });
    assert.equal(dupPost.status, 409);

    // User 2 submits rating 3 for store 1 -> avg should be 4
    const r2 = await request(app)
      .post(`/api/stores/${store1Id}/ratings`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ rating: 3 });
    assert.equal(r2.status, 201);
    assert.equal(r2.body.data.store.averageRating, 4);
    assert.equal(r2.body.data.store.totalRatings, 2);

    // User 1 updates rating 5 -> 4 -> avg should become 3.5
    const upd = await request(app)
      .put(`/api/stores/${store1Id}/ratings`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ rating: 4 });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.data.store.averageRating, 3.5);
    assert.equal(upd.body.data.store.userRating, 4);
  });

  it('scopes store owner dashboard strictly to their own store', async () => {
    const loginO1 = await request(app).post('/api/auth/login').send({
      email: 'owner1@test.local',
      password: VALID_PASS,
    });
    owner1Token = loginO1.body.data.token;

    const loginO2 = await request(app).post('/api/auth/login').send({
      email: 'owner2@test.local',
      password: VALID_PASS,
    });
    owner2Token = loginO2.body.data.token;

    const dash1 = await request(app)
      .get('/api/owner/dashboard?sortBy=rating&sortOrder=desc')
      .set('Authorization', `Bearer ${owner1Token}`);
    assert.equal(dash1.status, 200);
    assert.equal(dash1.body.data.selectedStore.id, store1Id);
    assert.equal(dash1.body.data.selectedStore.averageRating, 3.5);
    assert.equal(dash1.body.data.selectedStore.totalRatings, 2);
    assert.equal(dash1.body.data.ratings.length, 2);
    assert.equal(dash1.body.data.ratings[0].rating, 4);

    // Owner 2 cannot query Owner 1's store
    const forbidden = await request(app)
      .get(`/api/owner/dashboard?storeId=${store1Id}`)
      .set('Authorization', `Bearer ${owner2Token}`);
    assert.equal(forbidden.status, 403);
  });

  it('supports admin sorting, filtering, pagination, details, and password change', async () => {
    // Admin users filter by role + sort
    const usersRes = await request(app)
      .get('/api/admin/users?role=NORMAL_USER&sortBy=name&sortOrder=desc&limit=1&page=1')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(usersRes.status, 200);
    assert.equal(usersRes.body.data.items.length, 1);
    assert.equal(usersRes.body.data.items[0].name, 'Bob Montgomery Normal User');
    assert.equal(usersRes.body.data.pagination.total, 2);
    assert.equal(usersRes.body.data.pagination.totalPages, 2);

    // Store owner user details include owned store average rating
    const ownerDetail = await request(app)
      .get(`/api/admin/users/${owner1Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(ownerDetail.status, 200);
    assert.equal(ownerDetail.body.data.user.ownedStores[0].averageRating, 3.5);

    // Admin stores sorted by averageRating desc
    const storesRes = await request(app)
      .get('/api/admin/stores?sortBy=averageRating&sortOrder=desc')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(storesRes.status, 200);
    assert.equal(storesRes.body.data.items[0].id, store1Id);

    // Change password for user1
    const NEW_PASS = 'Updated@456';
    const chg = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ currentPassword: VALID_PASS, newPassword: NEW_PASS });
    assert.equal(chg.status, 200);

    const oldLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@test.local',
      password: VALID_PASS,
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@test.local',
      password: NEW_PASS,
    });
    assert.equal(newLogin.status, 200);
  });

  it('enforces store details and safe deletion rules for admin', async () => {
    const storeDetail = await request(app)
      .get(`/api/admin/stores/${store1Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(storeDetail.status, 200);
    assert.equal(storeDetail.body.data.store.ratings.length, 2);

    // Admin cannot delete themselves
    const selfDel = await request(app)
      .delete('/api/admin/users/1')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(selfDel.status, 400);

    // Admin cannot delete store owner who still owns a store
    const ownerDel = await request(app)
      .delete(`/api/admin/users/${owner2Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(ownerDel.status, 409);

    // Delete store2 first, then owner2 can be deleted cleanly
    const delStore2 = await request(app)
      .delete(`/api/admin/stores/${store2Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delStore2.status, 200);

    const delOwner2 = await request(app)
      .delete(`/api/admin/users/${owner2Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delOwner2.status, 200);
  });
});
