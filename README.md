# HackMatch

Find teammates for a hackathon, or host a team of your own.

HackMatch is a React and Express team finder. Guests can explore a small upcoming-event preview; an account unlocks event details, teammate search, team browsing, and join requests. The interface uses a warm editorial style with light and dark themes.

## What works today

- **Public landing page:** introduction and up to three upcoming events. Preview cards show only the event name, date, registration deadline, location, and tags; opening details requires sign-in.
- **Accounts and profiles:** email/password registration and sign-in, skills, experience, bio, links, availability, and optional uploaded avatar. There is no OAuth sign-in.
- **Hackathons:** searchable, filterable, paginated event list and details, with a link to find teams for an event.
- **People and teams:** search people by name, college, bio, or skill; browse and filter teams; host a team, set needed skills, and view its roster.
- **Join requests:** applicants see their own current request status on the team page. Leaders accept or decline pending requests on their dashboard or the team page. Dashboard teams, requests, and events load and retry independently.
- **Session handling:** expired sessions show one notification and return you to the page you were visiting after sign-in. Logging out clears cached API data and avatars, including pending avatar loads.
- **Accessibility and performance:** keyboard-accessible menus, associated form errors, reduced-motion support, larger touch targets, paginated responses, and short-lived caches.

The database schema also contains models for messages, notifications, project ideas, and badges; these are **not** shipped product features. Authentication uses JWTs, not OAuth or a user-facing roles system.

## Stack

- **Client:** React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, React Router
- **API:** Node.js 20, Express, TypeScript, Prisma, PostgreSQL, Zod, JWT
- **Testing:** Vitest, Supertest, Testing Library, Playwright

## Run locally

You need Node.js 20+, npm, and PostgreSQL 16 (Docker Compose can provide Postgres).

```bash
npm run install-all
docker compose up -d postgres
cp backend/.env.example backend/.env
npm run db:generate
npm run migrate
npm run db:seed
npm run dev
```

The client runs at **http://localhost:3000** and the API at **http://localhost:5000**. The example `DATABASE_URL` matches the Docker Compose Postgres service on port 5432; change `backend/.env` if your local database uses another address or credentials. Set a local `JWT_SECRET` of at least 32 characters. Seeding is an explicit command; `AUTO_SEED` defaults to `false`.

Prisma migrations in `backend/prisma/migrations` define the schema. The repeatable `npm run db:seed` command populates **12 demo users, 12 hackathons, 12 teams, 12 pending requests, 27 team memberships, and 13 event registrations**. Demo records are seed data, not schema migrations: run both migration and seed commands on each fresh database. Resetting a database permanently deletes its accounts and teams; only do this to a disposable **local** database you intend to replace.

### Demo accounts

Seeded accounts use the password `Demo1234!`.

| Try | Email |
| --- | --- |
| Regular user | `aisha.rahman@hackmatch.dev` |
| Team leader (Neural Sync) | `priya.menon@example.com` |
| Team leader (CareBridge AI) | `marcus.lee@example.com` |
| Applicant with a pending request | `yuki.tanaka@example.com` |

Priya's Neural Sync team and Marcus's CareBridge AI team have pending requests in the seed data, so you can try the leader flow without creating new accounts.

## Tests

```bash
npm run build:backend
npm run test:backend
npm --prefix client run lint
npm run build:client
npm run test:client
npm run test:e2e
```

Backend tests need a **separate local** Postgres database configured with `DATABASE_URL_TEST` (see `backend/.env.example`). Playwright needs a separate local database set with `E2E_DATABASE_URL`; its default is `hackmatch_e2e` on `localhost:5433`, so override it if you use the Compose database on port 5432. Create these test databases before running the suites. Playwright builds, migrates, and seeds its E2E database; it starts the API on port 5000 and the client on port 3100. Stop other servers on those ports first so it does not reuse an older instance. The test configuration rejects Neon/production-style database URLs.

For backend coverage, run `npm --prefix backend run test:coverage`. CI runs backend build and coverage tests, client lint/build/tests, and the Playwright journeys on pushes to `main` and `polish-v2` and on pull requests.

## API overview

Except for the public event preview and auth endpoints, these routes require a JWT.

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in and receive a JWT |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/hackathons/upcoming` | Public upcoming preview (`limit`, max 6; restricted fields) |
| `GET` | `/api/hackathons` | Paginated events (`search`, `mode`, `upcoming`, `tag`) |
| `GET` | `/api/hackathons/:id` | Event details |
| `GET` | `/api/users` | Paginated people (`search`, `skill`, `experience`) |
| `GET` | `/api/users/:id` | Profile details |
| `GET` | `/api/users/:id/avatar` | Cached WEBP avatar |
| `PUT` | `/api/users/profile` | Update profile or avatar |
| `GET` | `/api/teams` | Paginated teams (`search`, `skill`, `hackathonId`, `memberId`) |
| `POST` | `/api/teams` | Create a team |
| `GET` | `/api/teams/:id` | Team details and members |
| `PUT` | `/api/teams/:id` | Update team (leader) |
| `DELETE` | `/api/teams/:id` | Disband team (leader) |
| `GET` | `/api/requests` | Received or sent requests |
| `POST` | `/api/requests` | Send a join request |
| `GET` | `/api/requests/team/:teamId/mine` | Current user's latest join-request status only |
| `GET` | `/api/requests/team/:teamId` | Pending team requests (leader) |
| `PUT` | `/api/requests/:id/respond` | Accept or decline (leader) |

## Deployment configuration

The repository includes `render.yaml` and client build configuration for a Render API and Vercel client, but **their presence does not mean the app is deployed**. For a deployment, provide PostgreSQL through `DATABASE_URL`, a strong `JWT_SECRET`, the client origin in `CLIENT_URL`, and `AUTO_SEED=false` on the API. Apply Prisma migrations before starting the API. Set the client's build-time `VITE_API_URL` to the API origin. Do not put database secrets in client environment variables.
