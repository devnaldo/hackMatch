# HackMatch client

React 19 + TypeScript + Vite frontend for HackMatch.

## Scripts

- `npm run dev` — start the Vite dev server (port 3000)
- `npm run build` — type-check and build for production
- `npm run lint` — run ESLint
- `npm test` — run component tests
- `npm run test:coverage` — component tests with coverage

## Configuration

Set `VITE_API_URL` to the backend origin:

```bash
VITE_API_URL="http://localhost:5000"
```

## Structure

- `src/pages` — landing, hackathons, people, teams, requests, profile, auth
- `src/components` — shared cards, navigation, avatar, theme toggle, forms
- `src/store` — auth, server status, and toast state
- `src/utils` — avatar processing, date and error formatting

See the repository root `README.md` for setup, demo logins, tests, and deployment.
