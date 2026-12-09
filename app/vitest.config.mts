import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

// Tests de lógica pura (core, colores y tema), entorno Node. Nada de React Native.
export default defineConfig({
  resolve: {
    // Mismo alias que tsconfig ("@/..." → src/).
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/core/__tests__/**/*.test.ts', 'src/__tests__/**/*.test.ts'],
    exclude: ['node_modules/**'],
    environment: 'node',
  },
});
