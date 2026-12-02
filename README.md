# StorePulse — Store Rating Management System

A full-stack Store Rating Management System built with React, Tailwind CSS, Node.js, Express, and PostgreSQL. Implements role-based access control (`SYSTEM_ADMIN`, `NORMAL_USER`, `STORE_OWNER`), JWT authentication, normalized relational database design, strict frontend/backend validation, and production deployment configurations for Vercel, Render, and Neon PostgreSQL.

## Technology Stack

- **Frontend:** React 18, Vite, React Router, Axios, Tailwind CSS, Lucide React
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), bcrypt (`bcryptjs`), Zod validation, Helmet, CORS
- **Database:** PostgreSQL (`pg`) with parameterized SQL queries, relational constraints, and indexes
- **Testing:** Node.js test runner (`node --test`), Supertest, and `@electric-sql/pglite`

## Project Structure

```text
roxiler-store-rating-system/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loading and PostgreSQL pool management
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── database/        # SQL schema, migration runner, admin provisioning, demo seeder
│   │   ├── middleware/      # JWT authentication, RBAC authorization, validation, error handler
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & parameterized SQL queries
│   │   ├── utils/           # AppError, bcrypt helpers, JWT helpers, pagination/sort helpers
│   │   ├── validators/      # Zod validation schemas
│   │   ├── app.js           # Express app assembly
│   │   └── server.js        # HTTP server entry point & graceful shutdown
│   ├── tests/               # End-to-end API integration tests
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components (DataTable, Pagination, StarRating, Modal, etc.)
│   │   ├── context/         # AuthContext and ToastContext
│   │   ├── hooks/           # useAuth, useToast, useDebounce
│   │   ├── layouts/         # AuthLayout and responsive DashboardLayout
│   │   ├── pages/           # Role-specific dashboards, auth pages, account settings
│   │   ├── routes/          # ProtectedRoute, PublicOnlyRoute, AppRouter
│   │   ├── services/        # Axios API client & domain service modules
│   │   └── utils/           # Validation rules, constants, formatters
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── render.yaml              # Render deployment blueprint for backend
└── README.md
```

## Database Schema

Normalized PostgreSQL schema defined in `backend/src/database/schema.sql`:

- **`users`**: `id`, `name` (20–60 chars), `email` (unique), `password_hash`, `address` (max 400 chars), `role` (`SYSTEM_ADMIN`, `NORMAL_USER`, `STORE_OWNER`), `created_at`, `updated_at`.
- **`stores`**: `id`, `name` (20–60 chars), `email` (unique), `address` (1–400 chars), `owner_id` (`REFERENCES users(id) ON DELETE RESTRICT`), `created_at`, `updated_at`.
- **`ratings`**: `id`, `user_id` (`REFERENCES users(id) ON DELETE CASCADE`), `store_id` (`REFERENCES stores(id) ON DELETE CASCADE`), `rating` (`1..5`), `created_at`, `updated_at`, with `UNIQUE (user_id, store_id)`.

## Validation Rules

Enforced consistently on both frontend and backend:

- **Name (User & Store):** 20 to 60 characters
- **Email:** Standard valid email format (normalized lowercase, unique)
- **Address:** Required, maximum 400 characters
- **Password:** 8 to 16 characters, at least one uppercase letter (`A-Z`), at least one special character
- **Rating:** Integer from 1 to 5 (one rating per user per store; updatable)

## Local Development Setup

### Prerequisites

- Node.js >= 20
- PostgreSQL 14+ (local instance or a hosted Neon PostgreSQL database)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your PostgreSQL connection string (`DATABASE_URL`) and a strong `JWT_SECRET` (at least 32 characters).

Initialize the database tables and constraints:

```bash
npm run db:migrate
```

Provision the first System Administrator account securely (never hardcoded):

```bash
# Interactive mode (prompts for name, email, address, password)
npm run db:provision-admin
```

Or pass values via environment variables when running the provisioning script:

```bash
ADMIN_NAME="Primary System Administrator" \
ADMIN_EMAIL="admin@yourdomain.com" \
ADMIN_ADDRESS="100 Enterprise Way, Austin, TX" \
ADMIN_PASSWORD="YourStrong@Password" \
npm run db:provision-admin
```

Start the backend development server:

```bash
npm run dev
```

The API runs on `http://localhost:5000` (`GET /api/health`).

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The frontend runs on `http://localhost:5173`.

### 3. Running Automated Tests

The backend includes an automated integration test suite using Supertest and in-process PostgreSQL (`@electric-sql/pglite`), requiring no external database server:

```bash
cd backend
npm test
```

## Production Deployment

### 1. Database (Neon PostgreSQL)

1. Create a new project in [Neon](https://neon.tech).
2. Copy the pooled or direct PostgreSQL connection string (`?sslmode=require`).
3. Run `DATABASE_URL="<neon-url>" DATABASE_SSL=true npm --prefix backend run db:migrate` and `npm --prefix backend run db:provision-admin` once to initialize the schema and first admin account.

### 2. Backend (Render)

1. Connect the repository to [Render](https://render.com) using the included `render.yaml` blueprint or configure a Web Service with Root Directory `backend`.
2. Build Command: `npm install`
3. Start Command: `npm run db:migrate && npm start`
4. Health Check Path: `/api/health`
5. Set environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your-neon-connection-string>`
   - `DATABASE_SSL=true`
   - `JWT_SECRET=<strong-random-64-char-secret>`
   - `JWT_EXPIRES_IN=24h`
   - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`

### 3. Frontend (Vercel)

1. Import the repository into [Vercel](https://vercel.com) with Root Directory set to `frontend`.
2. Framework Preset: `Vite` (Output Directory: `dist`).
3. Add Environment Variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
4. `frontend/vercel.json` is preconfigured with SPA fallback rewrites so direct navigation to `/admin`, `/stores`, `/owner`, etc. works cleanly.

## API Endpoint Reference

All responses follow a consistent JSON envelope:
- Success: `{ "success": true, "message?": "...", "data": { ... } }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details?": { ... } } }`

### Health

- `GET /api/health` — Verifies API & PostgreSQL connectivity.

### Authentication (`/api/auth`)

- `POST /api/auth/register` — Public normal user self-registration (`NORMAL_USER` only).
- `POST /api/auth/login` — Authenticate any role (`SYSTEM_ADMIN`, `NORMAL_USER`, `STORE_OWNER`), returns JWT & user profile.
- `GET /api/auth/me` — Authenticated user profile (`Bearer` token required).
- `PATCH /api/auth/password` — Change current user's password (`currentPassword`, `newPassword`).

### System Administrator (`/api/admin`, requires `SYSTEM_ADMIN`)

- `GET /api/admin/stats` — Returns `{ totalUsers, totalStores, totalRatings }`.
- `GET /api/admin/users` — List users. Query params: `search`, `role`, `sortBy` (`name|email|address|role|createdAt`), `sortOrder` (`asc|desc`), `page`, `limit`.
- `GET /api/admin/users/:id` — Get user details (includes owned stores & average ratings for `STORE_OWNER`).
- `POST /api/admin/users` — Create user with role (`SYSTEM_ADMIN`, `NORMAL_USER`, `STORE_OWNER`).
- `DELETE /api/admin/users/:id` — Delete user (blocks self-deletion and store owners with active stores).
- `GET /api/admin/store-owners` — List all `STORE_OWNER` accounts for store assignment.
- `GET /api/admin/stores` — List stores. Query params: `search`, `minRating`, `ratingStatus` (`rated|unrated`), `sortBy` (`name|email|address|averageRating|totalRatings|createdAt`), `sortOrder` (`asc|desc`), `page`, `limit`.
- `GET /api/admin/stores/:id` — Get store details including owner info and submitted ratings.
- `POST /api/admin/stores` — Register a store (`name`, `email`, `address`, `ownerId`).
- `DELETE /api/admin/stores/:id` — Delete a store and cascade its ratings.

### Normal User Store Directory (`/api/stores`, requires `NORMAL_USER`)

- `GET /api/stores` — List stores with overall average rating and the authenticated user's rating. Query params: `search`, `name`, `address`, `minRating`, `ratedFilter` (`rated|unrated`), `sortBy` (`name|address|averageRating|userRating|totalRatings|createdAt`), `sortOrder` (`asc|desc`), `page`, `limit`.
- `POST /api/stores/:storeId/ratings` — Submit initial rating (`{ "rating": 1..5 }`). Returns `409` if already rated.
- `PUT /api/stores/:storeId/ratings` — Update existing rating (`{ "rating": 1..5 }`).

### Store Owner (`/api/owner`, requires `STORE_OWNER`)

- `GET /api/owner/dashboard` — Returns owner's stores, selected store summary (`averageRating`, `totalRatings`), rating distribution (`1..5`), and paginated list of users who rated the store. Query params: `storeId`, `search`, `rating`, `sortBy` (`userName|userEmail|rating|updatedAt`), `sortOrder` (`asc|desc`), `page`, `limit`.
