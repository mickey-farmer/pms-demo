import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// '@pms' points at the PMS source so the Academy uses the same pricing
// engine, hotel data and UI components as the system it teaches.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@pms': fileURLToPath(new URL('../pms/src', import.meta.url)) },
  },
  server: { port: 5174 },
  preview: { port: 4174 },
})
