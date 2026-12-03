import { execSync } from 'node:child_process';
import path from 'node:path';

export const TEST_DATABASE_URL =
  process.env.DATABASE_URL_TEST ||
  'postgresql://postgres:postgrespassword@localhost:5433/hackmatch_test?schema=public';

function assertLocalTestDatabase(url: string) {
  let hostname = '';
  try {
    hostname = new URL(url).hostname;
  } catch {
    throw new Error('DATABASE_URL_TEST is not a valid connection string.');
  }

  const forbidden = ['neon.tech', 'supabase.co', 'sslmode=require', 'render.com'];
  const looksProduction = forbidden.some((needle) => url.toLowerCase().includes(needle));
  const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';

  if (looksProduction || !isLocal) {
    throw new Error(
      `Refusing to run tests against a non-local database (host: ${hostname}). ` +
        'Set DATABASE_URL_TEST to a local Postgres instance (docker compose).'
    );
  }
}

export async function setup() {
  assertLocalTestDatabase(TEST_DATABASE_URL);

  const cwd = path.resolve(__dirname, '..');
  const env = {
    ...process.env,
    DATABASE_URL: TEST_DATABASE_URL,
    JWT_SECRET: 'test_secret_key_for_hackmatch_ci_1234567890',
    NODE_ENV: 'test',
  };

  execSync('npx prisma migrate reset --force --skip-generate --skip-seed', { cwd, env, stdio: 'pipe' });
  execSync('npx ts-node src/seed.ts', { cwd, env, stdio: 'pipe' });
}
