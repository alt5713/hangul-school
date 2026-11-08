import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['rules-tests/e2e.test.ts'], testTimeout: 60000 } });
