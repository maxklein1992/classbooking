import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
// Anti-clickjacking: deze pagina's mogen door niemand in een <iframe> worden
// gezet. X-Frame-Options voor oudere browsers, frame-ancestors voor moderne.
const securityHeaders = {
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy':
    "frame-ancestors 'none'; connect-src 'self' ws://localhost:3000",
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    headers: securityHeaders,
    // Same-origin in dev: de frontend praat met /api en Vite proxyt door naar
    // de backend. Zo werken de auth-cookies (SameSite=Strict) net als in prod,
    // waar Vercel /api doorproxyt. Cookies worden door de proxy meegestuurd.
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 3000,
    strictPort: true,
    headers: securityHeaders,
  },
})
