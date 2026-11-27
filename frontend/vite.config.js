import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    base: '/',
    server: {
      port: 5177,
      strictPort: true,
      proxy: { '/api': { target: env.BACKEND_PROXY_TARGET || 'http://localhost:4040', changeOrigin: true } },
    },
  };
});
