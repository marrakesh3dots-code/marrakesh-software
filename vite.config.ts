import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Writes dist/sw.js with the list of built files, versioned by their contents. */
function serviceWorker(): Plugin {
  let base = '/';
  return {
    name: 'erp-service-worker', apply: 'build',
    configResolved(c) { base = c.base; },
    generateBundle(_o, bundle) {
      const files = Object.keys(bundle).filter((f) => /\.(js|css|woff2)$/.test(f) && !/(cyrillic|greek|vietnamese)/.test(f)).map((f) => base + f);
      const version = crypto.createHash('sha256').update(files.sort().join() + fs.readFileSync('src/sw.js', 'utf8')).digest('hex').slice(0, 12);
      const src = fs.readFileSync('src/sw.js', 'utf8').replace('__VERSION__', version).replace('= __ASSETS__', `= ${JSON.stringify([...['index.html', 'offline.html', 'manifest.webmanifest', 'icons/icon-192.png', 'brand/marrakesh-logo-ivory.webp'].map((f) => base + f), ...files])}`);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

export default defineConfig({
  // Set VITE_BASE=/repo-name/ when the app is served from a sub-path, such as GitHub Pages.
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss(), serviceWorker()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: { port: 5180, strictPort: true, proxy: { '/api': { target: process.env.API_TARGET ?? 'http://127.0.0.1:5000' } } },
  build: { chunkSizeWarningLimit: 700 },
});
