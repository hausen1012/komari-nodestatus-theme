import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const komariPort = Number(process.env.KOMARI_PORT) || 25774;

export default defineConfig({
  base: './',
  plugins: [react()],
  esbuild: {
    legalComments: 'none'
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'assets',
    assetsInlineLimit: 0,
    modulePreload: {
      polyfill: false
    },
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom']
        }
      }
    }
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${komariPort}`,
        changeOrigin: true,
        ws: true
      }
    }
  }
});
