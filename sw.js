// Offline copy of the game. When you change any file, change VERSION too,
// otherwise returning players keep the copy they already have.
const VERSION = 'squish-53baabab4c';
const FILES = [
 "./",
 "index.html",
 "manifest.webmanifest",
 "src/audio.js",
 "src/backup.js",
 "src/bench.js",
 "src/build.js",
 "src/changelog.js",
 "src/chat.js",
 "src/community.js",
 "src/coolmakes.js",
 "src/core.js",
 "src/crisps.js",
 "src/data.js",
 "src/events.js",
 "src/faults.js",
 "src/filament.js",
 "src/grime.js",
 "src/heat.js",
 "src/hints.js",
 "src/hosts.js",
 "src/install.js",
 "src/kits.js",
 "src/machines.js",
 "src/machines2.js",
 "src/main.js",
 "src/makerset.js",
 "src/mesh.js",
 "src/meshworker.js",
 "src/models.js",
 "src/mugs.js",
 "src/orders.js",
 "src/paint.js",
 "src/plastic.js",
 "src/pops.js",
 "src/printer.js",
 "src/props.js",
 "src/rolls.js",
 "src/room.js",
 "src/share.js",
 "src/slicer.js",
 "src/smash.js",
 "src/stage.js",
 "src/stats.js",
 "src/studio.js",
 "src/textures.js",
 "src/update.js",
 "src/uploads.js",
 "src/uv.js",
 "src/zednzee.js",
 "style.css"
];
// three.js, fonts and icons hardly ever change, so an update does not download them again
const LIB = 'squish-lib-53ef50ed5e';
const LIBFILES = [
 "icons/icon-180.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/maskable-512.png",
 "icons/squish-180.png",
 "icons/squish-192.png",
 "icons/squish-512.png",
 "icons/squish-mask-512.png",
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
const fill = (n, L) => caches.open(n).then(c => c.addAll(L.map(f => new Request(f, { cache: 'reload' }))));
self.addEventListener('install', e => e.waitUntil(Promise.all([fill(VERSION, FILES), caches.has(LIB).then(h => h || fill(LIB, LIBFILES).catch(x => caches.delete(LIB).then(() => { throw x; })))]).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('squish-') && n !== VERSION && n !== LIB).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || caches.match(e.request, { ignoreSearch: true, cacheName: LIB })).catch(() => null).then(r => r || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
