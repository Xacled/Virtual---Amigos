import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const port = loadEnv(mode, '..', '').PORT || '8790';
  return {
  plugins: [react()],
  build: { chunkSizeWarningLimit: 2000 },
  server: { port: 5190, strictPort: true, proxy: { '/ws': { target: `ws://127.0.0.1:${port}`, ws: true }, '/api': `http://127.0.0.1:${port}` } },
};
});
