import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// In dev, /api/* is proxied to the API Gateway, so the browser never makes a
// cross-origin request (your backend has no CORS config).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080', // change if your gateway uses another port
        changeOrigin: true,
      },
    },
  },
})