import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unitAndApi.test.js'],
    testTimeout: 30000
  }
});
