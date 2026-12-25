/* Pekerja layanan WEBGIS: selalu ambil versi terbaru dari jaringan; salinan tersimpan hanya dipakai saat offline.
   Hanya file web ini yang disimpan (data peta tetap terenkripsi). Foto dan server unggah tidak disentuh. */
const N = 'webgis-cwis05';
/* Disimpan sejak awal supaya web tetap bisa dibuka saat offline (gambar satelit dan foto tetap memerlukan internet). */
const AWAL = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/gerbang.js', 'js/wilayah.js', 'js/app.js', 'js/presentasi.js', 'js/gerak.js', 'data/meta.json', 'data/peta.enc.json', 'data/peta.tamu.json', 'img/logo_jo.png', 'img/logo_wm.png', 'vendor/leaflet/leaflet.css', 'vendor/leaflet/leaflet.js', 'vendor/geist/geist.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(N).then(c => Promise.all(AWAL.map(x => fetch(x).then(r => r.ok && c.put(new URL(x, self.registration.scope).href, r)).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const kunci = u.origin + u.pathname;
  e.respondWith(fetch(r).then(x => { if (x.ok) { const s = x.clone(); e.waitUntil(caches.open(N).then(c => c.put(kunci, s))); } return x; })
    .catch(() => caches.match(kunci).then(x => x || Response.error())));
});
