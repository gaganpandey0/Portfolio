import { defineConfig } from 'vitest/config';

// Integration tests clear tables. Never inherit the developer's application database.
const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/gp_portfolio_test?schema=public';
const testDatabaseName = new URL(testDatabaseUrl).pathname.slice(1);
if (!testDatabaseName.endsWith('_test'))
  throw new Error('TEST_DATABASE_URL must point to a database ending in _test.');
process.env.DATABASE_URL = testDatabaseUrl;
process.env.DIRECT_DATABASE_URL = testDatabaseUrl;

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
