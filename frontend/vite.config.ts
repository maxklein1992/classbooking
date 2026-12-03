import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
// Anti-clickjacking: deze pagina's mogen door niemand in een <iframe> worden
// gezet. X-Frame-Options voor oudere browsers, frame-ancestors voor moderne.
const securityHeaders = {
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy':
    "frame-ancestors 'none'; connect-src 'self' http://localhost:3001 ws://localhost:3000",
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    headers: securityHeaders,
  },
  preview: {
    port: 3000,
    strictPort: true,
    headers: securityHeaders,
  },
})
