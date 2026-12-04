import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativo: funciona em GitHub Pages, Netlify, Vercel ou qualquer pasta estática
export default defineConfig({
  plugins: [react()],
  base: './',
})
