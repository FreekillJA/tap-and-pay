// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/public': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
      },
      // если картинки будут с бэка, например /img/...
      '/img': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
