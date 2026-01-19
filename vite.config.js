import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
        configure: (proxy, _options) => {
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            // Remove headers que podem causar problemas de CORS
            proxyReq.removeHeader('origin');
            proxyReq.removeHeader('referer');
            // Define headers que o backend pode esperar
            proxyReq.setHeader('host', 'localhost:8080');
          });
          proxy.on('proxyRes', (proxyRes, req, _res) => {
            // Adiciona headers CORS na resposta se necessário
            proxyRes.headers['Access-Control-Allow-Origin'] = '*';
            proxyRes.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS';
            proxyRes.headers['Access-Control-Allow-Headers'] = '*';
          });
        },
      },
    },
  },
})
