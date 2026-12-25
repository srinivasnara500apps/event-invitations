import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // The dev server runs inside the Node server (server/index.js --dev), which also serves the API.
  build: {
    // Mobile Safari 15.4+ is the oldest browser we target (needs svh units and `inert`).
    target: ['es2020', 'safari15', 'chrome100'],
  },
})
