/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // scripts/check-bundle-size.mjs reads the manifest to budget the first page and the lazy desk world separately
  // (it also owns the size limits: the three.js chunk is meant to be big, so Vite's own warning is raised past it)
  build: { manifest: true, chunkSizeWarningLimit: 900 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    unstubGlobals: true,
  },
})
