import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    reporters: ['default', ['junit', { outputFile: 'reports/junit/vitest.xml' }]],
    coverage: {
      provider: 'v8',
      reportsDirectory: 'reports/coverage',
      reporter: ['text-summary', 'json-summary', 'lcov', 'html'],
      // Business-logic scope (declared in docs/test-plan.md): domain rules, schemas, services/routes.
      include: ['packages/shared/src/**', 'apps/api/src/modules/**', 'apps/api/src/middleware/**', 'apps/api/src/config/**'],
      exclude: ['**/*.d.ts'],
      thresholds: { lines: 90, branches: 80 },
    },
    projects: [
      {
        extends: false,
        test: {
          name: 'unit', include: ['tests/unit/**/*.test.ts'], environment: 'node',
        },
      },
      {
        extends: false,
        test: {
          name: 'integration', include: ['tests/integration/**/*.test.ts'], environment: 'node',
          globalSetup: ['tests/fixtures/global-setup.ts'], fileParallelism: false, testTimeout: 30000,
          hookTimeout: 60000,
        },
      },
      {
        extends: false,
        test: {
          name: 'security', include: ['tests/security/**/*.test.ts'], environment: 'node',
          globalSetup: ['tests/fixtures/global-setup.ts'], fileParallelism: false, testTimeout: 30000,
          hookTimeout: 60000,
        },
      },
    ],
  },
});
