import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['rules-tests/rules.test.ts'], testTimeout: 20000 } });
