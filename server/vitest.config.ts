import { randomBytes } from 'node:crypto';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Migrates the test database once before the suite
    globalSetup: ['tests/helpers/global-setup.ts'],
    // NODE_ENV=test switches the database to <DB_NAME>_test (src/config/env.ts)
    // The session signing key is random per run, so the tests need no key from the local settings or CI
    env: { NODE_ENV: 'test', JWT_SECRET: randomBytes(32).toString('hex') },
    // Test files share one database, so they run one after another
    fileParallelism: false,
  },
});
