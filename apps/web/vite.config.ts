import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const webPort = Number(process.env.WEB_PORT ?? 5173);
const apiTarget = process.env.API_URL ?? 'http://localhost:3001';

/**
 * Preloads the hashed Geist text font from index.html, so it downloads alongside the JS bundle instead of
 * after the first render (fonts referenced from CSS are only fetched once text uses them). Geist Mono, used
 * only for task keys in fixed-width slots, is left to its metric-matched fallback to keep bandwidth for JS.
 */
function preloadTextFont(): Plugin {
  return {
    name: 'taskflow:preload-text-font',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (_html, ctx) =>
        Object.keys(ctx.bundle ?? {})
          .filter((file) => /(^|\/)Geist-Variable-[\w-]+\.woff2$/.test(file))
          .map((file) => ({ tag: 'link', injectTo: 'head' as const, attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${file}`, crossorigin: '' } })),
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadTextFont()],
  server: { port: webPort, strictPort: true, proxy: { '/api': { target: apiTarget, changeOrigin: false } } },
  preview: { port: webPort, strictPort: true, proxy: { '/api': { target: apiTarget, changeOrigin: false } } },
});
