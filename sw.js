// Offline copy of the game. When you change any file, change VERSION too,
// otherwise returning players keep the copy they already have.
const VERSION = 'squish-e5df7a803e';
const FILES = [
 "./",
 "icons/icon-180.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/maskable-512.png",
 "index.html",
 "manifest.webmanifest",
 "src/audio.js",
 "src/build.js",
 "src/changelog.js",
 "src/chat.js",
 "src/community.js",
 "src/coolmakes.js",
 "src/core.js",
 "src/data.js",
 "src/faults.js",
 "src/filament.js",
 "src/install.js",
 "src/machines.js",
 "src/main.js",
 "src/makerset.js",
 "src/mesh.js",
 "src/meshworker.js",
 "src/models.js",
 "src/orders.js",
 "src/printer.js",
 "src/props.js",
 "src/rolls.js",
 "src/room.js",
 "src/share.js",
 "src/slicer.js",
 "src/stage.js",
 "src/stats.js",
 "src/studio.js",
 "src/textures.js",
 "src/uploads.js",
 "style.css",
 "vendor/BufferGeometryUtils.js",
 "vendor/RoundedBoxGeometry.js",
 "vendor/THREE_LICENSE",
 "vendor/b400.woff2",
 "vendor/b500.woff2",
 "vendor/b600.woff2",
 "vendor/bc500.woff2",
 "vendor/bc600.woff2",
 "vendor/bc700.woff2",
 "vendor/three.core.js",
 "vendor/three.module.js"
];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('squish-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
