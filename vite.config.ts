import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// Files from public/ do not show up in the bundle, so they are listed by hand.
const PUBLIC = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

/** Writes sw.js with the list of built files, so the installed app opens offline. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = ['./', ...Object.keys(bundle), ...PUBLIC];
      // Asset names carry content hashes, so the list itself identifies the version.
      let hash = 0;
      for (const c of files.join() + Date.now()) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE = 'tycoon-${hash.toString(36)}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tycoon-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Pages: newest first, cached copy when offline. Hashed assets: cache first.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('./')));
  } else {
    e.respondWith(caches.match(e.request, { ignoreVary: true }).then((hit) => hit || fetch(e.request)));
  }
});
`,
      });
    },
  };
}

// Relative paths, so the build works at a domain root or in a sub-folder.
export default defineConfig({ base: './', plugins: [react(), offline()] });
