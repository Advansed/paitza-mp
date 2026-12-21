/// <reference types="vitest" />

import legacy from '@vitejs/plugin-legacy'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    legacy()
  ],
  server: {
    host: '127.0.0.1',
    port: 5173,
    watch: {
      ignored: ['**/node_modules/**', '**/.git/**', '**/android/**', '**/ios/**'],
    },
    proxy: {
      '/payler': {
        target: 'https://sandbox.payler.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/payler/, ''),
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
  }
})
