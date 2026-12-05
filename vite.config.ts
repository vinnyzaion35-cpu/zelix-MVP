import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/',
  // assetsInlineLimit 0: nada vira data: URI, compatível com a CSP estrita (font-src 'self')
  build: { sourcemap: false, assetsInlineLimit: 0 },
})
