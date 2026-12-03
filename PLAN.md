# HackMatch — Polish v2 Plan

## a) Feature audit (KEEP / FIX / REMOVE)

### Backend endpoints
| Endpoint | State | Decision |
|---|---|---|
| GET /api/health | works | KEEP |
| POST /auth/register | works, drops `experience` | FIX |
| POST /auth/login, GET /auth/me | works | KEEP |
| PUT /auth/password | works; client used wrong path/keys | KEEP + fix client |
| GET /users, GET /users/:id | public, leaks email/socials | FIX (strip email, add lookup endpoint) |
| PUT /users/profile | works | KEEP |
| GET/POST /teams, GET/PUT/DELETE /teams/:id | work | KEEP |
| POST /teams/:id/join | no transaction, duplicate of request flow | KEEP but make transactional (open teams only) |
| POST /teams/:id/leave | works | KEEP |
| GET /hackathons, /hackathons/:id | `upcoming`/`tag` filters ignored | FIX |
| POST /hackathons (admin) | no UI | REMOVE |
| POST /hackathons/:id/register | works; client called `/interested` | KEEP + fix client |
| GET /matches/teammates | works | KEEP |
| GET /matches/teams | unused | REMOVE |
| GET/POST /requests, PUT /requests/:id/respond | works; authz flaw | FIX + ADD GET /requests/team/:teamId |
| GET /messages/team/:teamId, POST /messages | POST lacks membership check | FIX |
| GET /notifications, PUT read / read-all | work | KEEP |
| GET/POST /ideas | work | KEEP |
| POST /ideas/:id/like | works; client called `/upvote` | KEEP + fix client |
| DELETE /ideas/:id | missing | ADD (owner/admin) |
| GET /admin/stats | partial shape | FIX (adds aggregates) |
| PUT /admin/users/:id/ban | works | KEEP |
| GET /admin/users, DELETE /admin/users/:id | missing | ADD (admin) |
| DELETE /teams/:teamId/members/:userId | missing (UI uses it) | ADD (leader/admin) |

### Client pages
Landing (REDESIGN), Login/Register (KEEP), Dashboard (FIX), Hackathons (FIX dates/filters),
HackathonDetail (FIX), BrowseTeams (FIX crash), TeamDetail (FIX), CreateTeam (KEEP),
MyTeam (FIX all actions), FindTeammates (FIX path), ProjectIdeas (FIX + remove fake metrics),
Notifications (KEEP), Profile (FIX password), UserProfile (FIX compatibility), Admin (FIX),
ChatWindow (FIX: REST send + socket receive).

### Fake / dead things to remove
- Dashboard mock activity feed.
- UserCard fabricated "college year" + "course projects".
- ProjectIdeas invented "Novelty / difficulty / team size".
- Landing "140+ classmates / 48 teams" and the mock workspace panel.
- Unused deps `@stomp/stompjs`, `sockjs-client`, `@types/sockjs-client`.
- `index.html` `global = window` shim, empty `App.css`.

## b) Performance causes
- Single 501 kB JS chunk (136 kB gzip) → no route code-splitting.
- Google Fonts via render-blocking `@import`.
- Full-size Unsplash avatar URLs.
- Dashboard: 5 sequential API calls; Navbar + App duplicate `/auth/me` & `/notifications`.
- No Prisma indexes on FKs/filters; some over-fetching; hackathons/ideas/chat unpaginated.
- Render free cold start measured 25 s; no UI feedback.
- Neon: direct connection per boot is fine at this scale.

## c) Security findings (ranked)
1. HIGH Socket.IO unauthenticated; anyone can join rooms. → JWT handshake + membership guard.
2. HIGH `POST /messages` no membership check. → enforce member/admin.
3. HIGH raw `error.message` leaked. → generic 500 in production + Zod messages.
4. MED respond-to-request accepts sender/anyone. → leader-only for join requests, target-only for invites.
5. MED public users expose email. → strip email, add authenticated `/users/lookup`.
6. MED no helmet, weak rate limiting. → helmet + stricter limits.
7. MED JWT hardcoded fallback. → fail-fast in production.
8. LOW Swagger exposed. → disabled in production unless `ENABLE_SWAGGER=true`.
9. Deps: ws/engine.io (high), cross-spawn via prisma (critical), vite (major), unused sockjs (critical).

## d) Journey bugs
Sign up (experience dropped) · hackathon dates Invalid Date · interest toggle wrong URL ·
browse teams crash (shape) · join request wrong path/payload · leader accept wrong path ·
invite by email unsupported · chat dead · upvote/delete idea wrong/missing · change password
wrong path · admin user list/delete missing · match path wrong on 3 pages.

## Implementation decisions
- Refactor `server.ts` → `app.ts` (export app, testable) + `server.ts` (listen).
- Zod validation middleware on every mutating route; shared error handler.
- Prisma: add indexes; generate an initial migration with `prisma migrate diff` (no DB needed),
  apply with `prisma migrate deploy`; update `render.yaml` start command.
- Seed: deterministic fixed ids + `upsert` → idempotent, never wipes real data; 8 users
  (1 admin + 7), 6 hackathons (future ISO dates), 6 teams, 7 ideas, notifications, messages, badges.
- Frontend: dark theme via remapped semantic tokens + targeted class cleanup; lazy routes;
  `Promise.all` dashboard; global "waking server" banner with retry; skeletons.
- Tests: Vitest+Supertest (test DB `hackmatch_test`, Neon guard), Vitest+RTL, Playwright.
- CI: `.github/workflows/ci.yml` (Postgres service, lint/build/test, Playwright job).
