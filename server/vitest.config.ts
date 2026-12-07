import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Migrates the test database once before the suite
    globalSetup: ['tests/helpers/global-setup.ts'],
    // NODE_ENV=test switches the database to <DB_NAME>_test (src/config/env.ts)
    env: { NODE_ENV: 'test' },
    // Test files share one database, so they run one after another
    fileParallelism: false,
  },
});
