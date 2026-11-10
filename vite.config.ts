import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The speech worker lazy-loads transformers.js, so it must be built as an ES module worker (code-splitting).
export default defineConfig({ plugins: [react()], base: './', worker: { format: 'es' }, test: { include: ['tests/**/*.test.ts'] } });
