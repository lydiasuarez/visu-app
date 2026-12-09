import { defineConfig } from 'vitest/config';

// Solo los tests de core (TypeScript puro, entorno Node). Nada de React Native.
export default defineConfig({
  test: {
    include: ['src/core/__tests__/**/*.test.ts'],
    exclude: ['node_modules/**'],
    environment: 'node',
  },
});
