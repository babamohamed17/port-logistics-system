import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        // Match GATEWAY_HOST_PORT in .env / docker-compose (default 18080 on Windows)
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:18080',
        changeOrigin: true,
      },
    },
  },
})
