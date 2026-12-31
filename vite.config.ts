import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 8077,
    open: true,
    proxy: {
      '/api': 'http://127.0.0.1:8091',
      '/unity': 'http://127.0.0.1:8091',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
