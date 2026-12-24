/* Pekerja layanan WEBGIS: selalu ambil versi terbaru dari jaringan; salinan tersimpan hanya dipakai saat offline.
   Hanya file web ini yang disimpan (data peta tetap terenkripsi). Foto dan server unggah tidak disentuh. */
const N = 'webgis-cwis05';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const kunci = u.origin + u.pathname;
  e.respondWith(fetch(r).then(x => { if (x.ok) { const s = x.clone(); e.waitUntil(caches.open(N).then(c => c.put(kunci, s))); } return x; })
    .catch(() => caches.match(kunci).then(x => x || Response.error())));
});
