import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const webPort = Number(process.env.WEB_PORT ?? 5173);
const apiTarget = process.env.API_URL ?? 'http://localhost:3001';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: webPort, strictPort: true, proxy: { '/api': { target: apiTarget, changeOrigin: false } } },
  preview: { port: webPort, strictPort: true, proxy: { '/api': { target: apiTarget, changeOrigin: false } } },
});
