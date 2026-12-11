import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const { PORT = '5000' } = loadEnv(mode, '../server', 'PORT');

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': `http://localhost:${PORT}` },
    },
    test: { environment: 'jsdom', include: ['tests/**/*.test.jsx'] },
  };
});
