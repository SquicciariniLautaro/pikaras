import fs from 'node:fs'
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

// Con `--mode cobro` sale un sitio aparte que tiene solo el cobro simple: otro
// arranque, otro titulo, sin las fotos de la tienda y sin aparecer en buscadores.
function soloCobro() {
  return {
    name: 'solo-cobro',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html
        .replace('/src/main.jsx', '/src/cobro/main.jsx')
        .replace(/<title>.*<\/title>/, '<title>Pikaras · Cobro</title>\n    <meta name="robots" content="noindex" />')
        .replace(/(<meta name="description" content=")[^"]*/, '$1Caja y ventas de Pikaras.'),
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'logo.png', source: fs.readFileSync(new URL('public/logo.png', import.meta.url)) })
      // Para que Vercel mande cualquier direccion a la pagina.
      this.emitFile({ type: 'asset', fileName: 'vercel.json', source: JSON.stringify({ rewrites: [{ source: '/(.*)', destination: '/index.html' }] }) })
    },
  }
}

export default defineConfig(({ mode, command }) => {
  const cobro = mode === 'cobro'
  return {
    plugins: [react(), tailwindcss(), cobro && soloCobro()],
    publicDir: cobro && command === 'build' ? false : 'public',
    css: {
      transformer: 'lightningcss',
      lightningcss: { targets: NAVEGADORES_CSS },
    },
    build: {
      outDir: cobro ? 'dist-cobro' : 'dist',
      cssMinify: 'lightningcss',
      target: ['chrome100', 'firefox100', 'safari15'],
    },
  }
})
