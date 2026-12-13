import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Em desenvolvimento o /api é proxyado para a API .NET (http://localhost:5100).
// Em produção o frontend usa VITE_API_URL (URL do Render).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5100',
        changeOrigin: true
      }
    }
  }
})
