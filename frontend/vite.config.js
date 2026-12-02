import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // One bundle is fine for this app; don't warn about its size.
    chunkSizeWarningLimit: 2000,
  },
  server: {
    // The frontend always calls relative /api/... URLs; Vite forwards them to Spring Boot.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
