import 'dotenv/config';

const TEST_DATABASE_URL =
  process.env.DATABASE_URL_TEST ||
  'postgresql://postgres:postgrespassword@localhost:5433/hackmatch_test?schema=public';

let hostname = '';
try {
  hostname = new URL(TEST_DATABASE_URL).hostname;
} catch {
  throw new Error('DATABASE_URL_TEST is not a valid connection string.');
}

const forbidden = ['neon.tech', 'supabase.co', 'sslmode=require', 'render.com'];
const looksProduction = forbidden.some((needle) => TEST_DATABASE_URL.toLowerCase().includes(needle));
const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';

if (looksProduction || !isLocal) {
  throw new Error(`Refusing to run tests against a non-local database (host: ${hostname}).`);
}

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test_secret_key_for_hackmatch_ci_1234567890';
process.env.NODE_ENV = 'test';
process.env.CLIENT_URL = '*';
process.env.AUTO_SEED = 'false';
