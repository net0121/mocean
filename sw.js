const CACHE = 'mocean-v23';
const FILES = ['./', 'index.html', 'style.css', 'vendor/fonts.css', 'vendor/pixi.min.js', 'js/fish.js', 'js/biomes.js', 'js/water.js', 'js/dungeons.js', 'js/powers.js', 'js/majic.js', 'js/mimic.js', 'js/realm.js', 'js/nessie.js', 'js/quest.js', 'js/anim.js', 'js/sky.js', 'js/multiplayer.js', 'js/game.js', 'js/menus.js', 'js/offline.js', 'manifest.json', 'icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mocean-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// network first so updates show up, cache when there's no connection
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if(e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/online')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if(res.ok){
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
