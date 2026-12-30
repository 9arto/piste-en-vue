/* Piste en vue — mode hors-ligne et mises à jour.
   À CHAQUE PUBLICATION : augmenter VERSION (et le libellé App.VERSION dans js/app.js),
   et ajouter tout nouveau fichier à la liste FILES.
   Images (dossier img/) : cache IMG séparé, gardé d'une version à l'autre (une mise à jour ne
   retélécharge que le code). Si une image change SANS changer de nom, augmenter IMG. */
const VERSION = 'piste-en-vue-v0.2.0';
const IMG = 'piste-en-vue-img-v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/theme.js', 'js/config.js', 'js/stock.js', 'js/moteur.js', 'js/vol.js', 'js/reseau.js', 'js/partie.js', 'js/scenes.js', 'js/scene-clair.js', 'js/scene-sombre.js', 'js/son.js', 'js/carnet.js', 'js/conseils.js', 'js/table.js', 'js/update.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  // Pas de skipWaiting ici : la nouvelle version attend que la personne touche « Installer » (bandeau).
  // Première installation : elle s'active toute seule (rien n'est en place).
});

self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

/* Ne supprime QUE les anciens caches de cette appli : les autres applis du même site partagent cette liste. */
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('piste-en-vue-') && k !== VERSION && k !== IMG).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Fichiers de l'appli : d'abord le réseau (toujours la dernière version), et si pas de réseau
   en 3 s (sous-sol, avion…), la copie en cache. Les autres sites (API) ne passent pas par ici. */
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/\/img\//.test(url.pathname)) { e.respondWith(cacheFirst(e.request)); return; }
  e.respondWith(networkFirst(e.request));
});

function cacheFirst(request) {
  return caches.open(IMG).then((c) => c.match(request, { ignoreSearch: true }).then((hit) => hit || fetch(request).then((res) => {
    if (res && res.ok) c.put(request, res.clone());
    return res;
  })));
}

function networkFirst(request) {
  return new Promise((resolve) => {
    let settled = false;
    const fallback = () => caches.match(request, { ignoreSearch: true }).then((hit) => hit || fetch(request));
    const timer = setTimeout(() => { if (!settled) { settled = true; resolve(fallback()); } }, 3000);
    // no-cache : le navigateur revérifie auprès du site au lieu de resservir une vieille copie.
    fetch(request, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(request, copy)); }
      if (!settled) { settled = true; clearTimeout(timer); resolve(res); }
    }).catch(() => {
      if (!settled) { settled = true; clearTimeout(timer); resolve(fallback()); }
    });
  });
}
