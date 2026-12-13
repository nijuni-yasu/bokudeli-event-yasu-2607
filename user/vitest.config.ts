import { defineConfig } from 'vitest/config'

import { alias } from './vite.alias'

export default defineConfig({
  // common のスキーマが参照する。vite.config.ts と同じ値にする
  define: {
    IS_SERVER: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
  resolve: {
    alias,
  },
})
