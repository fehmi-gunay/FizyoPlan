import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
    // Runs files one by one because they all share the same test database
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
