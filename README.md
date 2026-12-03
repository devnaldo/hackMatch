# HackMatch — hackathon team builder

HackMatch helps students and early-career developers find complementary hackathon teammates, form teams, and coordinate before and during an event. Build a skill profile, get ranked teammate matches, join or create a team, chat in real time, post project ideas, and track hackathons.

**Live demo:** [https://your-vercel-app.vercel.app](https://your-vercel-app.vercel.app) *(replace with your deployment URL)*
**API:** [https://hackmatch-backend.onrender.com/api/health](https://hackmatch-backend.onrender.com/api/health) *(replace with your deployment URL)*

> Note: the free Render backend sleeps after inactivity. The first request can take up to ~30 seconds; the UI shows a "waking up the server" banner while it boots.

---

## Features

- **Accounts & profiles** — JWT auth with bcrypt password hashing; skill, experience, availability, and social-link profiles.
- **Teammate matching** — weighted heuristic (skill overlap, college, experience) that ranks candidates.
- **Teams** — create, browse, filter, join/leave, and leader tools: invite by email, accept/decline requests, remove members, disband.
- **Team chat** — REST-backed history plus Socket.IO real-time delivery and typing indicators, restricted to team members.
- **Hackathons** — browse/filter by mode, tag, and upcoming; see dates, prize pools, tags, and register interest.
- **Project ideas** — post briefs, upvote, and delete your own.
- **Notifications** — real-time push plus an inbox with read state.
- **Admin console** — platform stats, user directory, ban/unban, and delete accounts (admin-only, enforced server-side).
- **Dark developer UI** — ⌘K command palette, countdown timers, roster progress bars, loading skeletons, toasts, empty/error states, and a fully responsive layout.
- **Hardening** — helmet, CORS allowlist, Zod validation on every mutating route, rate limiting, authenticated Socket.IO rooms, and generic production error messages.

## Tech stack

| Layer | Stack |
| --- | --- |
| Frontend | React 19, Vite 5, TypeScript, Tailwind CSS v4, Zustand, Axios, Socket.IO client |
| Backend | Node.js 20, Express 4, TypeScript, Prisma 6, Zod, JWT, bcrypt, helmet, express-rate-limit, Swagger |
| Database | PostgreSQL 16 (Neon in production) |
| Cache | Redis 7 (optional, in-memory fallback) |
| Realtime | Socket.IO |
| Tests | Vitest, Supertest, React Testing Library, Playwright |
| CI/CD | GitHub Actions, Render, Vercel |

## Screenshots

> Add screenshots here (landing page, dashboard, team room, admin console).

---

## Local setup

### Prerequisites

- Node.js 20+
- Docker (for Postgres + Redis), or your own PostgreSQL 16 / Redis 7
- npm

### 1. Install dependencies

```bash
npm run install-all
```

### 2. Start the database

```bash
docker compose up -d postgres redis
```

### 3. Configure environment

```bash
cp backend/.env.example backend/.env
cp client/.env.example client/.env
```

Edit `backend/.env` if your database credentials differ. The defaults match `docker-compose.yml` (`postgres` / `postgrespassword` on port `5432`).

### 4. Apply migrations and seed demo data

```bash
npm run migrate   # prisma migrate deploy
npm run db:seed   # idempotent seed (safe to run repeatedly)
```

### 5. Run the app

```bash
npm run dev
```

- Frontend: http://localhost:3000
- API: http://localhost:5000
- Swagger (development only): http://localhost:5000/api-docs

## Environment variables

### Backend (`backend/.env`)

| Variable | Description |
| --- | --- |
| `PORT` | API port (default `5000`) |
| `NODE_ENV` | `development` / `production` / `test` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated; `*` allows all |
| `DATABASE_URL` | PostgreSQL connection string |
| `DATABASE_URL_TEST` | Local database used by the backend test suite |
| `REDIS_URL` | Optional Redis URL (falls back to memory cache) |
| `JWT_SECRET` | Secret used to sign JWTs (required in production) |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `AUTO_SEED` | Seed demo data on boot when empty (`true`/`false`) |
| `API_URL` | Base URL shown in the Swagger docs |
| `ENABLE_SWAGGER` | Expose Swagger UI when `NODE_ENV=production` |

### Frontend (`client/.env`)

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Backend origin (e.g. `http://localhost:5000`) |

## Demo logins

The seed creates these accounts (all use the password `Demo1234!`):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `aisha.rahman@hackmatch.dev` | `Demo1234!` |
| Member (team leader) | `priya.menon@example.com` | `Demo1234!` |
| Member | `marcus.lee@example.com` | `Demo1234!` |

The seed also creates additional realistic profiles, six upcoming hackathons, six teams, seven project ideas, notifications, and team chat messages.

## Testing

Create the local test databases once (they must exist before the suites run):

```bash
docker exec -it hackmatch-postgres psql -U postgres \
  -c "CREATE DATABASE hackmatch_test;" \
  -c "CREATE DATABASE hackmatch_e2e;"
```

```bash
# Backend (Vitest + Supertest; uses DATABASE_URL_TEST, refuses non-local URLs)
npm run test:backend
npm run test:coverage --prefix backend

# Frontend (Vitest + React Testing Library)
npm run test:client
npm run test:coverage --prefix client

# End-to-end (Playwright; starts local backend + frontend automatically)
npx playwright install chromium
npm run test:e2e

# Everything
npm test
```

Backend coverage is enforced at **70% lines/statements** via `vitest.config.ts`. The backend suite covers auth (register, login, wrong password, expired/missing tokens), hackathons, teams (create/join/leave/full/leader rules), ideas, notifications, admin authorization, validation errors, 404s, the health route, and seed idempotency.

> The test and E2E setups refuse to run against a Neon/production database and only target `localhost`.

---

## Deploy notes

### Database — Neon

1. Create a free Neon Postgres project.
2. Copy the **direct (non-pooled)** connection string and append `?sslmode=require`.

### Backend — Render

Deploy with the included `render.yaml` (New → Blueprint), or create a Web Service manually:

- Root Directory: `backend`
- Build Command: `npm install --include=dev && npx prisma generate && npm run build`
- Start Command: `npx prisma migrate deploy && node dist/server.js`
- Health Check Path: `/api/health`
- Instance type: Free

Environment variables:

```
NODE_ENV=production
DATABASE_URL=<Neon direct connection string>
JWT_SECRET=<openssl rand -base64 48>
CLIENT_URL=https://<your-vercel-app>
API_URL=https://<your-render-service>/api
AUTO_SEED=true
```

### Frontend — Vercel

- Import the repository, set **Root Directory** to `client` (framework: Vite).
- Add environment variable `VITE_API_URL=https://<your-render-service>` and deploy.
- `client/vercel.json` rewrites deep links to `index.html` for client-side routing.

### Production database commands

**Fresh Neon database** — the Render start command (`prisma migrate deploy`) applies migrations automatically. To seed demo data once from your machine:

```bash
cd backend
export DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.aws.neon.tech/neondb?sslmode=require"
npx prisma migrate deploy
npm run db:seed
```

**Existing database created with `prisma db push`** (no migration history) — baseline it once so `prisma migrate deploy` can take over without failing:

```bash
cd backend
export DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.aws.neon.tech/neondb?sslmode=require"
npx prisma db push                                        # sync new indexes/defaults
npx prisma migrate resolve --applied 20261203000000_init  # mark the baseline as applied
npm run db:seed                                           # idempotent upsert
```

To fully reset a **demo-only** database (this deletes all rows — never run it if real users exist):

```bash
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.aws.neon.tech/neondb?sslmode=require" npx prisma migrate reset --force --skip-seed
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.aws.neon.tech/neondb?sslmode=require" npm run db:seed
```

## Project structure

```text
hackMatch/
├── backend/            Express + Prisma API, migrations, seed, tests
├── client/             React + Vite SPA, components, tests
├── e2e/                Playwright end-to-end tests
├── .github/workflows/  CI (backend, client, Playwright)
├── docker-compose.yml  Local Postgres + Redis (+ optional services)
├── playwright.config.ts
└── render.yaml         Render blueprint
```

## License

MIT — see [LICENSE](LICENSE).
