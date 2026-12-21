import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Tailwind v4 escribe los colores con oklch(), que los navegadores viejos no
// entienden. Lightning CSS agrega el color equivalente que si leen.
const NAVEGADORES_CSS = {
  chrome: 100 << 16,
  firefox: 100 << 16,
  safari: 15 << 16,
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  css: {
    transformer: 'lightningcss',
    lightningcss: { targets: NAVEGADORES_CSS },
  },
  build: {
    cssMinify: 'lightningcss',
    target: ['chrome100', 'firefox100', 'safari15'],
  },
})
