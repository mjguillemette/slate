import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@mjguillemette/slate/core': path.resolve(__dirname, '../../packages/slate/src/core/index.ts'),
      '@mjguillemette/slate/react': path.resolve(__dirname, '../../packages/slate/src/react/index.ts'),
      '@mjguillemette/slate': path.resolve(__dirname, '../../packages/slate/src/index.ts'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
