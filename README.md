# HackMatch

Find teammates for a hackathon, and host your own team.

HackMatch is a focused hackathon team finder. Guests get a short introduction and a preview of upcoming events; signing in unlocks event details, people search, team browsing, and join requests. Build a profile with the skills you bring, find complementary teammates, and let team leaders manage requests from a simple dashboard.

## Features

- **Public landing page** — a short product introduction and three real upcoming hackathons. Event details, teams, people, and profiles require an account.
- **Accounts and profiles** — email/password auth, skill list, experience level, bio, links, availability, and an optional uploaded profile picture.
- **Hackathons** — searchable, paginated list with event details and a shortcut to teams for that event.
- **People search** — find teammates by name, college, bio, or skill.
- **Teams** — browse open teams, filter by skill, view the roster, and create a team with the skills you still need.
- **Join requests** — send one request per team; leaders accept or decline pending requests from the dashboard or the team page.
- **Avatars** — PNG/JPG/WEBP uploads are center-cropped to 256×256, converted to WEBP under 150 KB, and served from a cached endpoint. Initials are used when no picture exists.
- **Light and dark themes** — follows the system by default, can be toggled, and persists without a flash on reload.
- **Fast lists** — paginated APIs return only card fields, with short-lived server/client caches and optimistic feedback.

## Stack

- **Client:** React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, React Router
- **Backend:** Node.js 20, Express, TypeScript, Prisma, PostgreSQL, Zod, JWT
- **Tests:** Vitest, Supertest, Testing Library, Playwright

## Local setup

Prerequisites: Node.js 20+, npm, PostgreSQL 16 (or Docker).

```bash
# 1. Install dependencies
npm run install-all

# 2. Start a local Postgres (Docker)
docker compose up -d postgres

# 3. Configure the backend
cp backend/.env.example backend/.env
# Edit backend/.env if your Postgres credentials/port differ.

# 4. Generate the Prisma client and apply migrations
npm run db:generate
npm run migrate

# 5. Seed demo data (8 users, 6 hackathons, 6 teams, 5 pending join requests)
npm run db:seed

# 6. Run the app
npm run dev
```

The client runs at `http://localhost:3000`; the API runs at `http://localhost:5000`.

### Demo logins

Password for every seeded account: `Demo1234!`

| Role | Email |
| --- | --- |
| Regular user | `aisha.rahman@hackmatch.dev` |
| Team leader (Neural Sync) | `priya.menon@example.com` |
| Team leader (CareBridge AI) | `marcus.lee@example.com` |
| Applicant with a pending request | `yuki.tanaka@example.com` |

Priya's **Neural Sync** team has 3/4 members and a pending request from Yuki. Marcus's **CareBridge AI** team has two pending requests. Both are good pages for testing the leader flow.

## Tests

```bash
# Backend: build, integration tests, and coverage (local Postgres required)
npm run test:backend

# Client: lint, production build, and component tests
npm run build:client
npm --prefix client run lint
npm run test:client

# End-to-end: Playwright builds/migrates/seeds a local E2E database
npm run test:e2e
```

The test suite refuses to run against a Neon/production database. Set `DATABASE_URL_TEST` (backend tests) and `E2E_DATABASE_URL` (Playwright) to local Postgres databases.

## API overview

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in and receive a JWT |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/hackathons/upcoming` | Public upcoming-hackathon preview (`limit`, max 6) |
| `GET` | `/api/hackathons` | Authenticated, paginated hackathons (`search`, `mode`, `upcoming`, `tag`) |
| `GET` | `/api/hackathons/:id` | Authenticated hackathon details |
| `GET` | `/api/users` | Authenticated, paginated profiles (`search`, `skill`, `experience`) |
| `GET` | `/api/users/:id` | Authenticated profile |
| `GET` | `/api/users/:id/avatar` | Authenticated, cached WEBP avatar |
| `PUT` | `/api/users/profile` | Update profile or avatar |
| `GET` | `/api/teams` | Authenticated, paginated teams (`search`, `skill`, `hackathonId`, `memberId`) |
| `POST` | `/api/teams` | Create a team |
| `GET` | `/api/teams/:id` | Authenticated team details and members |
| `PUT` | `/api/teams/:id` | Update a team (leader) |
| `DELETE` | `/api/teams/:id` | Disband a team (leader) |
| `GET` | `/api/requests` | Received or sent requests |
| `POST` | `/api/requests` | Send a join request |
| `GET` | `/api/requests/team/:teamId` | Pending requests for a team (leader) |
| `PUT` | `/api/requests/:id/respond` | Accept or decline a request (leader) |

## Production deploy

The only schema change in this release is additive: a nullable `avatar` column and a `hasAvatar` boolean defaulting to `false`.

### 1. Database (Neon)

Run this before deploying the backend:

```bash
cd backend
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require" npx prisma migrate deploy
```

Use the direct, non-pooled Neon connection string for migrations.

### 2. Backend (Render)

- Build command: `npm install --include=dev && npx prisma generate && npm run build`
- Start command: `npx prisma migrate deploy && node dist/server.js`
- Environment variables:
  - `DATABASE_URL` — production Postgres/Neon URL
  - `JWT_SECRET` — a long random secret (for example `openssl rand -base64 32`)
  - `CLIENT_URL` — your deployed client origin
  - `NODE_ENV=production`
  - `AUTO_SEED=false`

### 3. Client (Vercel)

- Root directory: `client`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL=https://your-backend.onrender.com`

The free Render instance sleeps after inactivity; the UI shows a banner and reloads once the API wakes.

## License

MIT
