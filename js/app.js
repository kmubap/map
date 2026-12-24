/* WEBGIS CWIS-05 — peta jaringan, titik SR rencana, dan foto dokumentasi per titik GPS.
   Pengaturan ada di js/config.js. */
(() => {
'use strict';
const C = window.CFG;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem('c05_' + k) || ''; localStorage.setItem('c05_' + k, v); } catch (e) { return ''; } };
const fmt = (n, d = 0) => Number(n).toLocaleString('id-ID', {minimumFractionDigits: d, maximumFractionDigits: d});
const ymd = d => new Date(d).toLocaleDateString('en-CA', {timeZone: C.TZ});
const dPlus = (s, n) => { const q = s.split('-').map(Number); return new Date(Date.UTC(q[0], q[1] - 1, q[2] + n)).toISOString().slice(0, 10); };
const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'], BLN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const dTxt = (s, full) => { if (!s) return ''; const q = s.split('-').map(Number), w = new Date(Date.UTC(q[0], q[1] - 1, q[2])).getUTCDay(); return (full ? HARI[w] + ', ' : '') + q[2] + ' ' + (full ? BLN[q[1] - 1] : BLN[q[1] - 1].slice(0, 3)) + ' ' + q[0]; };
const jam = w => { const d = new Date(w); return isNaN(d) ? '' : d.toLocaleTimeString('id-ID', {timeZone: C.TZ, hour: '2-digit', minute: '2-digit', hour12: false}).replace('.', ':'); };
const drv = (id, w) => 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + w;
/* Mode lihat saja (masuk tanpa kode): tanpa unggah dan tanpa download; foto tidak bisa diklik kanan, disalin, ditarik, atau dicetak. */
let TAMU = false;
/* Foto kecil. Saat mode lihat saja gambar dibungkus agar klik/tekan lama tidak pernah mengenai gambarnya. */
const fImg = (p, w, atr) => { const im = '<img src="' + drv(p.id, w) + '" alt="" loading="lazy" referrerpolicy="no-referrer"'; return TAMU ? '<span class="fs" ' + atr + '>' + im + ' draggable="false"></span>' : im + ' ' + atr + '>'; };
function modeTamu() {
  TAMU = true; document.documentElement.classList.add('tamu');
  TOUR[3] = ['Mode lihat saja', 'Anda masuk tanpa kode, jadi foto hanya dapat dilihat. Untuk mengunggah atau mengunduh foto, tekan tombol Lihat saja di peta lalu masuk dengan kode akses.'];
  $('bFoto').remove(); $('lbD').remove(); $('bKode').hidden = false; $('bKode').onclick = () => location.reload();
  const tolak = e => { if (!e.target.closest || !e.target.closest('input,textarea')) e.preventDefault(); };
  ['contextmenu', 'dragstart', 'copy', 'cut'].forEach(n => document.addEventListener(n, tolak, true));
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['s', 'p'].includes(e.key.toLowerCase())) { e.preventDefault(); toast('Mode lihat saja: foto tidak dapat disimpan atau dicetak'); } }, true);
}
const mob = () => matchMedia('(max-width:820px),(max-height:500px)').matches;
let tT; const toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => e.classList.remove('on'), 3200); };

$('judul').innerHTML = '<span class="jp">' + esc(C.JUDUL) + '</span><span class="js">' + esc(C.JUDUL_SINGKAT || C.JUDUL).replace(' ', '<i class="dtl"> ') + '</i></span>'; $('subjudul').textContent = C.SUBJUDUL; document.title = C.JUDUL;

/* ---------- Peta ---------- */
const map = L.map('map', {preferCanvas: true, zoomControl: false, maxZoom: 22, zoomSnap: .5, renderer: L.canvas({tolerance: 6})}).setView(C.PUSAT, C.ZOOM);
L.control.zoom({position: 'topright'}).addTo(map);
/* Pilihan peta dasar. 'terang': peta berlatar terang (pipa putih digambar abu-abu agar terlihat). */
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/', ESRI_ATR = 'Tiles © Esri — Maxar, Earthstar Geographics, GIS User Community';
const tile = (path, nz, atr) => L.tileLayer(ESRI + path + '/MapServer/tile/{z}/{y}/{x}', {maxZoom: 22, maxNativeZoom: nz || 19, attribution: atr || ESRI_ATR});
const BMDEF = [
  ['esri', 'Satelit', '🛰', false, () => [tile('World_Imagery')]],
  ['esri_label', 'Satelit + label', '🏷', false, () => [tile('World_Imagery'), tile('Reference/World_Transportation', 19), tile('Reference/World_Boundaries_and_Places', 19)]],
  ['esri_street', 'Jalan (Esri)', '🛣', true, () => [tile('World_Street_Map')]],
  ['esri_topo', 'Topografi', '⛰', true, () => [tile('World_Topo_Map')]]
];
const BM = {}; BMDEF.forEach(([k, n, ic, terang, mk]) => { BM[k] = {k, n, ic, terang, mk, g: null}; });
let bmReady = false;
let bmNow = BM[LS('bm')] ? LS('bm') : (BM[C.BASEMAP] ? C.BASEMAP : 'esri');
function bmSet(k) {
  if (!BM[k]) return;
  const old = BM[bmNow]; if (old && old.g) map.removeLayer(old.g);
  bmNow = k; const b = BM[k]; if (!b.g) b.g = L.layerGroup(b.mk()); b.g.addTo(map); LS('bm', k);
  document.querySelectorAll('[data-b]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.b === k)));
  if (bmReady) { restylePipa(); legend(); }
}
const bmBtns = cls => BMDEF.map(([k, n, ic]) => '<button class="btn ' + cls + '" type="button" data-b="' + k + '" aria-pressed="false">' + n + '</button>').join('');
$('bm').innerHTML = bmBtns('bmb');
$('bm').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) bmSet(b.dataset.b); });
/* Tombol pilih peta dasar di atas peta */
const BmCtl = L.Control.extend({onAdd() {
  const d = L.DomUtil.create('div', 'bmc');
  d.innerHTML = '<button class="btn bmt" type="button" title="Pilih jenis peta Esri" aria-expanded="false"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5"/></svg>Jenis peta</button><div class="bmm glass" hidden>' + bmBtns('bmb') + '</div>';
  const t = d.querySelector('.bmt'), m = d.querySelector('.bmm');
  t.onclick = () => { m.hidden = !m.hidden; t.setAttribute('aria-expanded', String(!m.hidden)); };
  m.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) { bmSet(b.dataset.b); m.hidden = true; t.setAttribute('aria-expanded', 'false'); } });
  L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation && L.DomEvent.disableScrollPropagation(d); return d;
}});
map.addControl(new BmCtl({position: 'bottomleft'}));
bmSet(bmNow);
map.createPane('pPipa').style.zIndex = 410; map.createPane('pTitik').style.zIndex = 620; map.createPane('pFoto').style.zIndex = 650;

const SR_WARNA = '#4ade80';
/* Jenis pekerjaan untuk foto dokumentasi (urutan = urutan di formulir & panel). Kata kunci dipakai juga untuk foto lama. */
const JENIS = [
  ['pipa', 'Pemasangan pipa (open trench)', '#3d78ff', /pipa|galian|open|trench|lateral|persil/i],
  ['jacking', 'Pipe jacking & shaft', '#e77aa9', /jack|shaft/i],
  ['manhole', 'Manhole & inspection chamber', '#3cc4cf', /manhole|\bmh\b|chamber/i],
  ['sr', 'Sambungan rumah (SR)', '#4ade80', /sambungan|\bsr\b|house|inlet/i],
  ['survei', 'Survei & pengukuran', '#fbbf24', /survei|ukur|stake|patok/i],
  ['testpit', 'Test pit & bor', '#ff7a69', /test ?pit|bor/i],
  ['reinstate', 'Pengembalian kondisi (reinstatement)', '#a78bfa', /pengembalian|reinstat|aspal|paving|beton/i],
  ['k3', 'K3 / HSE', '#fb923c', /k3|hse|safety/i],
  ['lain', 'Lainnya', '#94a3b8', null]
];
const JW = Object.fromEntries(JENIS.map(j => [j[0], j[2]])), JN = Object.fromEntries(JENIS.map(j => [j[0], j[1]]));
const jenisKey = t => { const x = String(t || ''); if (!x) return 'lain'; const e = JENIS.find(j => j[1] === x); if (e) return e[0]; const m = ['jacking', 'testpit', 'survei', 'k3', 'reinstate', 'manhole', 'sr', 'pipa'].find(k => JENIS.find(j => j[0] === k)[3].test(x)); return m || 'lain'; };
let fJ = null; // filter jenis pekerjaan pada foto
$('fJenis').innerHTML = JENIS.map(j => '<option>' + esc(j[1]) + '</option>').join('');

let PIPA, GARIS, MH, SR, FOTOS = [];
const byId = new Map();            // id (huruf kecil) -> {t:'mh'|'sr', id, ll, layer}
const G = {batas: L.featureGroup(), arah: L.featureGroup(), pipa: L.featureGroup(), mh: L.featureGroup(), sr: L.featureGroup(), foto: L.featureGroup()};
const LY = [
  ['pipa', 'Jalur pipa', true],
  ['arah', 'Arah aliran', true],
  ['batas', 'Batas zona pekerjaan', true],
  ['mh', 'Manhole', true],
  ['foto', 'Foto dokumentasi pekerjaan', true],
  ['sr', 'Titik SR rencana (gambar kerja)', false]
];
const lyOn = (() => { try { return JSON.parse(LS('ly') || '{}'); } catch (e) { return {}; } })();

const BATAS = '#c0392b', jenisPipa = p => p.pipa || C.LAYER_PIPA[p.layer] || 'Pipa';
const pipaColor = c => (c === '#ffffff' && BM[bmNow] && BM[bmNow].terang) ? '#5a6577' : c;
function restylePipa() { G.arah.eachLayer(l => l.setStyle && l.setStyle({color: pipaColor('#ffffff')})); G.pipa.eachLayer(l => l.setStyle && l !== pipaSel && l.setStyle({color: pipaColor(l.feature.properties.layer)})); }
const nearZoomR = () => map.getZoom() >= 18 ? 6 : map.getZoom() >= 16.5 ? 4.5 : 3;

/* ---------- Terbang masuk ----------
   Begitu halaman kode terlewati, peta terbang dari ketinggian menuju lokasi proyek. Jaringan pipa muncul setelah tiba,
   karena kanvasnya buram bila diperbesar saat terbang. Dilewati bila perangkat meminta gerakan minimal. */
let sudahTiba; const tiba = new Promise(r => { sudahTiba = r; });
if (!window.GATE) sudahTiba();
function terbangSiap() {
  const lewati = matchMedia('(prefers-reduced-motion:reduce)').matches || location.hash === '#unggah', DUR = 3;
  if (!lewati) { document.body.classList.add('terbang'); map.setView(C.PUSAT, C.ZOOM - 5, {animate: false}); }
  addEventListener('gerbang:lewat', () => {
    if (lewati) { sudahTiba(); return; }
    let t = 0; const selesai = () => { clearTimeout(t); map.off('moveend', selesai); document.body.classList.remove('terbang'); sudahTiba(); };
    map.invalidateSize({pan: false}); map.setView(C.PUSAT, C.ZOOM - 5, {animate: false});
    map.flyTo(C.PUSAT, C.ZOOM, {duration: DUR}); map.on('moveend', selesai); t = setTimeout(selesai, DUR * 1000 + 600);
  }, {once: true});
}

/* ---------- Data ---------- */
const getJSON = name => window.DATA_INLINE && window.DATA_INLINE[name] ? Promise.resolve(window.DATA_INLINE[name]) : fetch('data/' + name + '.geojson', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(name); return r.json(); });

(window.GATE || Promise.resolve(null)).then(d => { if (d) { if (d.tamu) modeTamu(); terbangSiap(); window.DATA_INLINE = d; C.FOTO_URL = d.foto_url || C.FOTO_URL; map.invalidateSize(); } return Promise.all(['pipa', 'manhole', 'sr_rencana'].map(n => getJSON(n).catch(() => ({type: 'FeatureCollection', features: []})))); }).then(([p, m, s]) => {
  /* KMZ mencampur pipa dengan panah arah aliran, garis batas zona, dan coretan detail; hanya 'pipa' yang dihitung sebagai pipa. */
  const jn = (...k) => ({type: 'FeatureCollection', features: p.features.filter(f => k.includes(f.properties.jenis || 'pipa'))});
  PIPA = jn('pipa'); GARIS = {arah: jn('aliran', 'detail'), batas: jn('batas')}; MH = m; SR = s;
  buildMh(); buildPipa(); buildSr(); buildLayers(); legend(); ringkas(); fillLists(); bmReady = true; window.__petaSiap = true;
  if (C.FOTO_URL) { loadFoto(); } else { $('bFoto').title = 'Fitur foto belum aktif (FOTO_URL kosong di js/config.js)'; }
  if (location.hash === '#unggah') openUp();
  if (!LS('tour')) tiba.then(() => setTimeout(tourOpen, 500));
});
fetch('data/meta.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).then(j => { if (j && j.updated) $('upd').innerHTML = 'Data diperbarui <b>' + esc(dTxt(ymd(j.updated))) + '</b>'; }).catch(() => {});

/* Jalur pipa bisa diklik: ujung-ujungnya dicocokkan ke manhole terdekat (≤ 4 m) agar tampil "MH-A – MH-B". */
let pipaSel = null;
const pipaStyle = f => ({color: pipaColor(f.properties.layer), weight: 3.5, opacity: .95});
function buildPipa() {
  G.pipa.clearLayers(); G.arah.clearLayers(); G.batas.clearLayers();
  L.geoJSON(GARIS.batas, {pane: 'pPipa', interactive: false, style: {color: BATAS, weight: 2, opacity: .9, dashArray: '8 6'}}).eachLayer(l => G.batas.addLayer(l));
  L.geoJSON(GARIS.arah, {pane: 'pPipa', interactive: false, style: {color: pipaColor('#ffffff'), weight: 1.5, opacity: .9}}).eachLayer(l => G.arah.addLayer(l));
  const mhs = MH.features.map(m => ({id: m.properties.manhole_id, ll: L.latLng(m.geometry.coordinates[1], m.geometry.coordinates[0])}));
  const ujung = c => { const q = L.latLng(c[1], c[0]); let best = 4, r = null; mhs.forEach(m => { const d = q.distanceTo(m.ll); if (d < best) { best = d; r = m.id; } }); return r; };
  L.geoJSON(PIPA, {pane: 'pPipa', style: pipaStyle, onEachFeature: (f, l) => {
    const p = f.properties, cs = f.geometry.coordinates, mid = cs[Math.floor((cs.length - 1) / 2)], mid2 = cs[Math.ceil((cs.length - 1) / 2)];
    const o = {t: 'pipa', id: p.pipe_id, ll: [(mid[1] + mid2[1]) / 2, (mid[0] + mid2[0]) / 2], layer: l, f, dari: ujung(cs[0]), ke: ujung(cs[cs.length - 1])};
    byId.set(p.pipe_id.toLowerCase(), o);
    l.bindTooltip((o.dari && o.ke ? o.dari + ' – ' + o.ke + ' · ' : '') + jenisPipa(p) + ' · ' + fmt(p.length_m, 1) + ' m', {sticky: true});
    l.bindPopup(() => popTitik(o), {maxWidth: 340});
    l.on('mouseover', () => { if (l !== pipaSel) l.setStyle({weight: 6}); });
    l.on('mouseout', () => { if (l !== pipaSel) l.setStyle(pipaStyle(f)); });
    l.on('click', e => { if (mOn) return; selPipa(l); o.klik = e.latlng; });
  }}).eachLayer(l => G.pipa.addLayer(l));
}
function selPipa(l) {
  if (pipaSel && pipaSel !== l) pipaSel.setStyle(pipaStyle(pipaSel.feature));
  pipaSel = l; if (l) { l.setStyle({weight: 7, color: '#ff7a69'}); l.bringToFront && l.bringToFront(); }
}
map.on('popupclose', e => { if (pipaSel && e.popup && e.popup._source === pipaSel) selPipa(null); });
function buildMh() {
  G.mh.clearLayers();
  MH.features.forEach(f => {
    const id = f.properties.manhole_id, ll = [f.geometry.coordinates[1], f.geometry.coordinates[0]];
    const o = {t: 'mh', id, ll}; byId.set(id.toLowerCase(), o);
    o.layer = L.circleMarker(ll, {pane: 'pTitik', radius: nearZoomR(), color: '#fff', weight: 1.5, fillColor: '#0f1a33', fillOpacity: 1}).bindTooltip(id, {direction: 'top'}).bindPopup(() => popTitik(o), {maxWidth: 340});
    G.mh.addLayer(o.layer);
  });
}
function buildSr() {
  G.sr.clearLayers();
  SR.features.forEach(f => {
    const id = f.properties.sr_id, ll = [f.geometry.coordinates[1], f.geometry.coordinates[0]];
    const o = {t: 'sr', id, ll, zona: f.properties.zona}; byId.set(id.toLowerCase(), o);
    o.layer = L.circleMarker(ll, {pane: 'pTitik', radius: nearZoomR(), color: '#fff', weight: 1.2, fillColor: SR_WARNA, fillOpacity: 1}).bindTooltip(id, {direction: 'top'}).bindPopup(() => popTitik(o), {maxWidth: 340});
    G.sr.addLayer(o.layer);
  });
}
map.on('zoomend', () => { const r = nearZoomR(); G.mh.eachLayer(l => l.setRadius && l.setRadius(r)); G.sr.eachLayer(l => l.setRadius && l.setRadius(r)); });

function showLayerOf(o) {
  const k = {sr: 'sr', mh: 'mh', pipa: 'pipa'}[o && o.t]; if (!k) return;
  const i = document.querySelector('#lyList input[data-k="' + k + '"]'); if (i && !i.checked) { i.checked = true; i.onchange(); }
}
function buildLayers() {
  $('lyList').innerHTML = LY.map(([k, n, d]) => '<label class="ly"><input type="checkbox" data-k="' + k + '"' + ((lyOn[k] ?? d) ? ' checked' : '') + '> ' + esc(n) + '</label>').join('');
  $('lyList').querySelectorAll('input').forEach(i => { const sync = () => { const k = i.dataset.k; if (i.checked) G[k].addTo(map); else map.removeLayer(G[k]); lyOn[k] = i.checked; LS('ly', JSON.stringify(lyOn)); }; i.onchange = sync; sync(); });
}
function legend() {
  const seen = new Map(); PIPA.features.forEach(f => { const q = f.properties; seen.set(q.layer, (seen.get(q.layer) || 0) + (q.length_m || 0)); });
  let h = Object.entries(C.LAYER_PIPA).filter(([c]) => seen.has(c)).map(([c, n]) => '<div class="lg"><span class="sw" style="background:' + pipaColor(c) + '"></span>' + esc(n) + '<small class="m">' + fmt(seen.get(c)) + ' m</small></div>').join('');
  h += '<div class="lg"><span class="sw pts" style="border-color:' + BATAS + '"></span>Batas zona pekerjaan</div>';
  h += '<div class="lg"><svg class="pnh" viewBox="0 0 24 12" aria-hidden="true"><path d="M4 1.500L20 6 4 10.500 7.500 6z" fill="none" stroke="' + pipaColor('#ffffff') + '" stroke-width="1.600"/></svg>Arah aliran</div>';
  h += '<div class="lg"><span class="dot" style="background:#0f1a33"></span>Manhole</div>';
  h += '<div class="lg"><span class="dot" style="background:' + SR_WARNA + '"></span>Titik SR rencana (gambar kerja)</div>';
  h += '<div class="lg"><span class="fmk" style="width:18px;height:18px"><span></span></span>Foto dokumentasi · warna = jenis pekerjaan (lihat Aktivitas lapangan)</div>';
  $('legend').innerHTML = h;
}
function ringkas() {
  $('kMh').textContent = fmt(MH.features.length);
  $('kRuas').textContent = fmt(PIPA.features.length);
  $('kPipa').innerHTML = fmt(PIPA.features.reduce((a, f) => a + (f.properties.length_m || 0), 0) / 1000, 2) + '<small> km</small>';
}
function fillLists() {
  const ids = [...byId.values()].map(o => o.id).sort();
  $('dlCari').innerHTML = $('dlId').innerHTML = ids.map(v => '<option value="' + esc(v) + '">').join('');
}


/* ---------- Popup titik ---------- */
function popTitik(o) {
  let h = '<h4>' + esc(o.id) + '</h4><table class="pp">';
  if (o.t === 'mh') {
    h += '<tr><td>Jenis</td><td>Manhole</td></tr>';
    const terhubung = [...byId.values()].filter(x => x.t === 'pipa' && (x.dari === o.id || x.ke === o.id));
    if (terhubung.length) h += '<tr><td>Pipa terhubung</td><td>' + terhubung.map(x => esc(x.dari === o.id ? (x.ke || x.id) : (x.dari || x.id))).join(', ') + '</td></tr>';
  } else if (o.t === 'pipa') {
    const p = o.f.properties;
    h = '<h4>' + esc(o.dari && o.ke ? o.dari + ' – ' + o.ke : 'Jalur pipa ' + o.id) + '</h4><table class="pp">';
    h += '<tr><td>ID ruas</td><td>' + esc(o.id) + '</td></tr><tr><td>Jenis pipa</td><td><span class="sw" style="background:' + pipaColor(p.layer) + ';display:inline-block;vertical-align:middle;margin-right:6px"></span>' + esc(jenisPipa(p)) + '</td></tr>' + (p.metode ? '<tr><td>Metode</td><td>' + esc(p.metode) + '</td></tr>' : '');
    h += '<tr><td>Panjang</td><td>' + fmt(p.length_m, 1) + ' m</td></tr><tr><td>Manhole ujung</td><td>' + esc(o.dari || '–') + ' dan ' + esc(o.ke || '–') + '</td></tr>';
  }
  else {
    h += '<tr><td>Jenis</td><td>Titik SR rencana (gambar kerja)</td></tr>' + (o.zona ? '<tr><td>Zona gambar</td><td>' + esc(o.zona) + '</td></tr>' : '');
  }
  h += '<tr><td>' + (o.t === 'pipa' ? 'Titik tengah' : 'Koordinat') + '</td><td>' + o.ll[0].toFixed(6) + ', ' + o.ll[1].toFixed(6) + '</td></tr></table>';
  const pair = new Set([o.id]); window.__plist = FOTOS.filter(p => { const l = fLink(p); return l && pair.has(l.id); }).sort(fSort); const ph = window.__plist;
  if (ph.length) h += '<div class="sm" style="margin-top:6px">' + ph.length + ' foto dokumentasi</div><div class="ph">' + ph.slice(0, 8).map(p => fImg(p, 200, 'data-lb="__p" data-fid="' + esc(p.id) + '"')).join('') + '</div>';
  h += '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">' + (TAMU ? '' : '<button class="btn sm" data-up="' + esc(o.id) + '"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/></svg>Unggah foto ' + (o.t === 'pipa' ? 'ruas ini' : 'titik ini') + '</button>') + '<a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + o.ll[0] + ',' + o.ll[1] + '">Navigasi</a></div>';
  return h;
}
map.on('popupopen', e => {
  const el = e.popup.getElement(); if (!el) return;
  el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { map.closePopup(); openUp(b.dataset.up); });
  el.querySelectorAll('[data-fid]').forEach(im => im.onclick = () => {
    const list = im.dataset.lb === '__g' ? (window.__glist || []) : (window.__plist || []);
    lbOpen(list, Math.max(0, list.findIndex(p => p.id === im.dataset.fid)));
  });
});

/* ---------- Cari ---------- */
$('cari').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const q = $('cari').value.trim().toLowerCase(); if (!q) return;
  let o = byId.get(q) || [...byId.values()].find(x => x.id.toLowerCase().includes(q));
  if (!o) { toast('Titik "' + $('cari').value + '" tidak ditemukan'); return; }
  showLayerOf(o); map.setView(o.ll, 19); if (o.layer) setTimeout(() => o.layer.openPopup(), 300); if (mob()) $('cari').blur();
});

/* ---------- Kontrol peta: GPS & ukur ---------- */
const Ctl = L.Control.extend({onAdd() {
  const d = L.DomUtil.create('div', 'lc leaflet-bar');
  d.innerHTML = '<a id="cGps" title="Lokasi saya (GPS)"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 2v3M12 19v3M2 12h3M19 12h3M12 12h.01"/></svg></a><a id="cMsr" title="Ukur jarak"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16.5L16.5 3 21 7.5 7.5 21zM7 12.5l2 2M10.5 9l2 2M14 5.5l2 2"/></svg></a><a id="cHome" title="Kembali ke tampilan awal"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg></a>';
  L.DomEvent.disableClickPropagation(d); return d;
}});
map.addControl(new Ctl({position: 'topright'}));
let me = null, meAcc = null, gpsOn = false, first = false;
$('cGps').onclick = () => {
  if (gpsOn) { map.stopLocate(); [me, meAcc].forEach(x => x && map.removeLayer(x)); me = meAcc = null; gpsOn = false; $('cGps').classList.remove('on'); return; }
  if (!navigator.geolocation) { toast('Perangkat ini tidak mendukung GPS'); return; }
  gpsOn = first = true; $('cGps').classList.add('on'); toast('Mencari lokasi…');
  map.locate({watch: true, enableHighAccuracy: true, setView: false, maximumAge: 5000});
};
map.on('locationfound', e => {
  if (!me) { meAcc = L.circle(e.latlng, {radius: e.accuracy, color: '#3c83d6', weight: 1, fillOpacity: .12, interactive: false}).addTo(map); me = L.circleMarker(e.latlng, {radius: 8, color: '#fff', weight: 3, fillColor: '#3c83d6', fillOpacity: 1, interactive: false}).addTo(map); }
  else { me.setLatLng(e.latlng); meAcc.setLatLng(e.latlng).setRadius(e.accuracy); }
  if (first) { first = false; map.flyTo(e.latlng, Math.max(map.getZoom(), 18)); toast('Akurasi sekitar ' + Math.round(e.accuracy) + ' m'); }
});
map.on('locationerror', e => { gpsOn = false; $('cGps').classList.remove('on'); map.stopLocate(); toast(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini.' : 'Lokasi belum didapat. Pastikan GPS aktif dan coba di tempat terbuka.'); });
$('cHome').onclick = () => map.setView(C.PUSAT, C.ZOOM);
let mOn = false, mPts = [], mLine = L.polyline([], {color: '#fbbf24', weight: 3, dashArray: '6 4'}), mDots = L.layerGroup();
const msrDraw = () => { mLine.setLatLngs(mPts); mDots.clearLayers(); mPts.forEach(p => mDots.addLayer(L.circleMarker(p, {radius: 4, color: '#fbbf24', fillOpacity: 1, interactive: false}))); let d = 0; for (let i = 1; i < mPts.length; i++) d += map.distance(mPts[i - 1], mPts[i]); $('msrT').textContent = d >= 1000 ? fmt(d / 1000, 3) + ' km' : fmt(d, 1) + ' m'; };
const msrSet = on => { mOn = on; $('msr').hidden = !on; $('cMsr').classList.toggle('on', on); if (on) { mLine.addTo(map); mDots.addTo(map); map.getContainer().style.cursor = 'crosshair'; } else { mPts = []; msrDraw(); map.removeLayer(mLine); map.removeLayer(mDots); map.getContainer().style.cursor = ''; } };
$('cMsr').onclick = () => msrSet(!mOn); $('msrX').onclick = () => msrSet(false); $('msrU').onclick = () => { mPts.pop(); msrDraw(); }; $('msrC').onclick = () => { mPts = []; msrDraw(); };
map.on('click', e => { if (mOn) { mPts.push(e.latlng); msrDraw(); } });
map.on('popupopen', () => { if (mOn) map.closePopup(); });

/* ---------- Header ---------- */
/* Panel meluncur dari kiri. Di laptop peta menyempit setelah panel masuk dan melebar sebelum panel keluar, jadi tidak ada celah kosong. */
const side = $('side'), GESER = 320;
let pnT = 0;
function panelSet(buka, diam) {
  clearTimeout(pnT); side.style.transform = ''; $('bLipat').style.transform = ''; document.body.classList.remove('seret');
  if (diam) document.body.classList.add('diam');
  document.body.classList.toggle('nop', !buka); $('bPanel').setAttribute('aria-pressed', String(buka));
  $('bLipat').setAttribute('aria-label', buka ? 'Sembunyikan panel' : 'Tampilkan panel'); $('bLipat').title = $('bLipat').getAttribute('aria-label'); $('bLipat').setAttribute('aria-expanded', String(buka));
  const lebar = () => { document.body.classList.toggle('sempit', buka); map.invalidateSize({pan: false}); };
  if (!buka || diam) lebar(); else pnT = setTimeout(lebar, GESER);
  if (diam) { void side.offsetWidth; requestAnimationFrame(() => document.body.classList.remove('diam')); }
}
const panelBuka = () => !document.body.classList.contains('nop');
$('bPanel').onclick = () => panelSet(!panelBuka());
/* Geser dengan jari di panel (atau tarik gagang di tepinya) ke kiri untuk menyembunyikan, ke kanan untuk membuka. */
function geser(el, siapa) {
  let d = null, telan = false;
  el.addEventListener('pointerdown', e => { if (e.button || (siapa === 'panel' && (e.pointerType === 'mouse' || !panelBuka()))) return; telan = false; d = {x: e.clientX, y: e.clientY, t: performance.now(), on: false, buka: panelBuka(), w: side.offsetWidth + 24, dx: 0}; if (siapa === 'gagang') try { el.setPointerCapture(e.pointerId); } catch (x) {} });
  el.addEventListener('pointermove', e => {
    if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { d = null; return; } if (Math.abs(dx) < 10) return; d.on = true; document.body.classList.add('seret'); try { el.setPointerCapture(e.pointerId); } catch (x) {} }
    d.dx = d.buka ? Math.max(-d.w, Math.min(0, dx)) : Math.max(0, Math.min(d.w, dx));
    side.style.transform = 'translateX(' + (d.buka ? d.dx : d.dx - d.w) + 'px)'; $('bLipat').style.transform = 'translateX(' + (d.buka ? d.dx : d.dx - d.w) + 'px)';
  });
  const lepas = e => { if (!d) return; const g = d; d = null; if (!g.on) return; telan = true; setTimeout(() => { telan = false; }, 60); const v = Math.abs(g.dx) / Math.max(1, performance.now() - g.t), cukup = Math.abs(g.dx) > g.w * .28 || (v > .5 && Math.abs(g.dx) > 30); void side.offsetWidth; panelSet(e.type === 'pointercancel' ? g.buka : cukup ? !g.buka : g.buka); };
  el.addEventListener('pointerup', lepas); el.addEventListener('pointercancel', lepas);
  el.addEventListener('click', e => { if (telan) { e.stopPropagation(); e.preventDefault(); telan = false; } }, true);
}
$('bLipat').onclick = () => panelSet(!panelBuka()); geser(side, 'panel'); geser($('bLipat'), 'gagang');
panelSet(!mob(), true);
$('bTema').onclick = () => { const terang = document.documentElement.dataset.tema !== 'terang'; if (terang) document.documentElement.dataset.tema = 'terang'; else delete document.documentElement.dataset.tema; LS('tema', terang ? 'terang' : 'gelap'); };

/* ================= FOTO ================= */
let fDate = ymd(new Date()), fDays = 7;
const fWin = () => ({a: fDays >= 9999 ? '0000-00-00' : dPlus(fDate, -(fDays - 1)), b: fDate});
const fIn = p => { const w = fWin(); return p.day >= w.a && p.day <= w.b; };
const fSort = (a, b) => new Date(b.w) - new Date(a.w);
$('dTgl').value = fDate; $('dTgl').max = fDate;
$('dTgl').onchange = () => { if (/^\d{4}-\d{2}-\d{2}$/.test($('dTgl').value)) { fDate = $('dTgl').value > ymd(new Date()) ? ymd(new Date()) : $('dTgl').value; renderFoto(); } };
$('dPrev').onclick = () => { fDate = dPlus(fDate, -1); $('dTgl').value = fDate; renderFoto(); };
$('dNext').onclick = () => { const t = ymd(new Date()); if (fDate < t) { fDate = dPlus(fDate, 1); $('dTgl').value = fDate; renderFoto(); } };
$('dRentang').onchange = () => { fDays = +$('dRentang').value; renderFoto(); };

function loadFoto() {
  fetch(C.FOTO_URL + '?mode=foto', {cache: 'no-store'}).then(r => r.json()).then(a => {
    FOTOS = (Array.isArray(a) ? a : []).filter(p => p && p.id && isFinite(p.lat) && isFinite(p.lng)).map(p => { p.lat = +p.lat; p.lng = +p.lng; p.day = /^\d{4}-\d{2}-\d{2}$/.test(p.tg || '') ? p.tg : ymd(p.w); delete p._l; return p; });
    renderFoto();
  }).catch(() => toast('Gagal memuat daftar foto'));
}
/* Mengaitkan foto ke titik: lewat ID yang diisi petugas, atau manhole/SR terdekat dalam radius C.RADIUS_KAIT_M. */
function fLink(p) {
  if (p._l !== undefined) return p._l;
  let r = null; const k = String(p.k || '').trim().toLowerCase();
  if (k && byId.has(k)) r = byId.get(k);
  if (!r) { const q = L.latLng(p.lat, p.lng); let best = C.RADIUS_KAIT_M; byId.forEach(o => { if (o.t === 'pipa') return; const d = q.distanceTo(o.ll); if (d < best) { best = d; r = o; } }); }
  return (p._l = r);
}
function renderFoto() {
  G.foto.clearLayers();
  const all = FOTOS.filter(fIn), vis = fJ ? all.filter(p => jenisKey(p.j) === fJ) : all, grp = new Map();
  aktivitas(all, vis);
  vis.forEach(p => { const l = fLink(p), key = l ? 'id:' + l.id : 'g:' + p.lat.toFixed(4) + ',' + p.lng.toFixed(4); if (!grp.has(key)) grp.set(key, {l, list: [], ll: l ? l.ll : [p.lat, p.lng]}); grp.get(key).list.push(p); });
  grp.forEach(o => {
    o.list.sort(fSort);
    L.marker(o.ll, {pane: 'pFoto', icon: L.divIcon({className: '', html: '<div class="fmk" style="background:' + JW[jenisKey(o.list[0].j)] + '"><span>' + o.list.length + '</span></div>', iconSize: [30, 30], iconAnchor: [4, 30], popupAnchor: [11, -28]})})
      .bindTooltip((o.l ? o.l.id : 'Titik GPS') + ' · ' + o.list.length + ' foto · ' + dTxt(o.list[0].day), {direction: 'right'})
      .bindPopup(() => o.l ? popTitik(o.l) : popGps(o), {maxWidth: 340}).addTo(G.foto);
  });
  const w = fWin();
  $('dInfo').textContent = vis.length + ' foto' + (fDays >= 9999 ? ' (semua)' : fDays > 1 ? ' · ' + dTxt(w.a) + ' – ' + dTxt(w.b) : ' · ' + dTxt(w.b));
  if (!$('baru').hidden) baruRender(); topRender(); if (!$('gal').hidden) galRender();
}
function aktivitas(all, vis) {
  const cnt = {}; all.forEach(p => { const k = jenisKey(p.j); cnt[k] = (cnt[k] || 0) + 1; });
  const max = Math.max(1, ...Object.values(cnt));
  const titik = new Set(vis.map(p => { const l = fLink(p); return l ? l.id : p.lat.toFixed(4) + ',' + p.lng.toFixed(4); })).size, org = new Set(vis.map(p => fNorm(p.n))).size;
  $('aFoto').textContent = fmt(vis.length) + (fJ ? '' : '');
  $('aInfo').textContent = (fJ ? JN[fJ] + ' · ' : '') + 'foto di ' + fmt(titik) + ' titik/ruas oleh ' + fmt(org) + ' kontributor' + (C.FOTO_URL ? '' : ' · fitur foto belum aktif');
  $('actList').innerHTML = JENIS.map(([k, n, c]) => '<button type="button" class="act' + (cnt[k] ? '' : ' nol') + '" data-j="' + k + '" aria-pressed="' + (fJ === k) + '"><i style="background:' + c + '"></i><span>' + esc(n) + '</span><b>' + fmt(cnt[k] || 0) + '</b><span class="bar"><i style="width:' + ((cnt[k] || 0) / max * 100) + '%;background:' + c + '"></i></span></button>').join('');
}
$('actList').addEventListener('click', e => { const b = e.target.closest('[data-j]'); if (!b) return; fJ = fJ === b.dataset.j ? null : b.dataset.j; renderFoto(); });
function popGps(o) {
  window.__glist = o.list;
  return '<h4>Foto di titik GPS</h4><div class="sm">' + o.ll[0].toFixed(6) + ', ' + o.ll[1].toFixed(6) + ' · ' + o.list.length + ' foto</div><div class="ph">' + o.list.slice(0, 8).map(p => fImg(p, 200, 'data-lb="__g" data-fid="' + esc(p.id) + '"')).join('') + '</div>';
}

/* ----- Lightbox ----- */
let lbL = [], lbI = 0;
/* Panggung foto: foto baru masuk meluncur, foto lama keluar ke arah sebaliknya. */
const tenang = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function relTampil(st, src, arah, alt, kecil) {
  const lama = [...st.children], im = new Image(); im.alt = alt || ''; im.draggable = false; im.referrerPolicy = 'no-referrer'; im.className = 'sl';
  if (kecil) { im.src = kecil; const hd = new Image(); hd.referrerPolicy = 'no-referrer'; hd.onload = () => { im.src = src; }; hd.src = src; } else im.src = src;
  const dari = parseFloat(st.dataset.dx) || 0; st.dataset.dx = ''; st.append(im);
  lama.slice(0, -1).forEach(x => x.remove()); const old = lama[lama.length - 1];
  if (!old) return im;
  if (!arah || tenang()) { old.remove(); return im; }
  const W = st.clientWidth + 24, o = {duration: 340, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'both'};
  old.getAnimations().forEach(x => x.cancel()); old.style.transform = '';
  old.animate([{transform: 'translateX(' + dari + 'px)'}, {transform: 'translateX(' + (-arah * W) + 'px)'}], o).onfinish = () => old.remove();
  im.animate([{transform: 'translateX(' + (arah * W + dari) + 'px)'}, {transform: 'none'}], {...o, fill: 'backwards'}); return im;
}
/* Usap foto dengan jari ke kiri/kanan. */
function relUsap(st, pindah, banyak) {
  let d = null; const kini = () => st.lastElementChild;
  st.addEventListener('pointerdown', e => { if (e.button) return; d = {x: e.clientX, y: e.clientY, dx: 0, on: false}; });
  st.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d.x; if (!d.on) { if (Math.abs(dx) < 8 || Math.abs(e.clientY - d.y) > Math.abs(dx)) return; d.on = true; try { st.setPointerCapture(e.pointerId); } catch (x) {} } d.dx = banyak() ? dx : dx * .25; if (kini()) kini().style.transform = 'translateX(' + d.dx + 'px)'; });
  const lepas = e => { if (!d) return; const g = d; d = null; if (!g.on || !kini()) return;
    if (e.type === 'pointerup' && banyak() && Math.abs(g.dx) > Math.min(90, st.clientWidth * .18)) { st.dataset.dx = g.dx; pindah(g.dx < 0 ? 1 : -1); }
    else { const k = kini(); k.style.transform = ''; if (!tenang()) k.animate([{transform: 'translateX(' + g.dx + 'px)'}, {transform: 'none'}], {duration: 200, easing: 'ease-out'}); } };
  st.addEventListener('pointerup', lepas); st.addEventListener('pointercancel', lepas);
}
function lbShow(i, arah) {
  lbI = (i + lbL.length) % lbL.length; const p = lbL[lbI], l = fLink(p);
  relTampil($('lbS'), drv(p.id, TAMU ? 1200 : 2000), arah || 0, p.d || 'Foto dokumentasi', drv(p.id, 400)); $('lbH').textContent = p.d || 'Tanpa keterangan';
  $('lbM').innerHTML = '<span class="chip">' + esc(dTxt(p.day, true)) + ' · ' + jam(p.w) + '</span>' + (l ? '<span class="chip">' + esc(l.id) + '</span>' : '') + (p.j ? '<span class="chip">' + esc(p.j) + '</span>' : '') + tagOrang(p.n) + (p.a ? '<span class="chip">±' + esc(p.a) + ' m</span>' : '');
  $('lbC').textContent = (lbI + 1) + ' / ' + lbL.length; lbNow = p;
  $('lbP').disabled = $('lbN').disabled = lbL.length < 2;
  if (lbL.length > 1) [1, -1].forEach(s => { const n = lbL[(lbI + s + lbL.length) % lbL.length]; const a = new Image(); a.referrerPolicy = 'no-referrer'; a.src = drv(n.id, 400); });
}
function lbOpen(l, i) { if (!l.length) return; lbL = l.slice(); $('lbS').innerHTML = ''; $('lb').hidden = false; lbShow(i); }
$('lbP').onclick = () => lbShow(lbI - 1, -1); $('lbN').onclick = () => lbShow(lbI + 1, 1); relUsap($('lbS'), s => lbShow(lbI + s, s), () => lbL.length > 1); $('lbX').onclick = () => { $('lb').hidden = true; };
/* Unduh foto ukuran asli langsung ke perangkat; bila gagal, pakai tautan unduh Google Drive. */
let lbNow = null;
$('lbD').onclick = async () => {
  const p = lbNow, b = $('lbD'); if (!p || b.disabled) return; b.disabled = true; b.classList.add('muat');
  const a = document.createElement('a'); let u = '';
  try {
    const r = await fetch('https://lh3.googleusercontent.com/d/' + encodeURIComponent(p.id) + '=s0'); if (!r.ok) throw 0;
    const bl = await r.blob(); if (!/^image\//.test(bl.type)) throw 0;
    u = URL.createObjectURL(bl); a.href = u; a.download = ['CWIS-05', p.tg, p.k || 'GPS', String(p.id).slice(-5)].join('_').replace(/[^\w.-]+/g, '-') + (bl.type === 'image/png' ? '.png' : '.jpg');
  } catch (e) { a.href = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(p.id); a.target = '_blank'; a.rel = 'noopener'; }
  document.body.append(a); a.click(); a.remove(); if (u) setTimeout(() => URL.revokeObjectURL(u), 30000);
  b.disabled = false; b.classList.remove('muat');
};
$('lb').addEventListener('click', e => { if (e.target === $('lb')) $('lb').hidden = true; });
document.addEventListener('keydown', e => { if ($('lb').hidden) return; if (e.key === 'Escape') $('lb').hidden = true; else if (lbL.length > 1 && e.key === 'ArrowLeft') lbShow(lbI - 1, -1); else if (lbL.length > 1 && e.key === 'ArrowRight') lbShow(lbI + 1, 1); });

/* ----- Daftar kegiatan terbaru ----- */
const fNorm = x => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
function baruRender() {
  const vis = FOTOS.filter(fIn).sort(fSort), g = new Map();
  vis.forEach(p => { const k = p.day + '|' + fNorm(p.d); if (!g.has(k)) g.set(k, {day: p.day, d: String(p.d || '').trim(), list: []}); g.get(k).list.push(p); });
  const w = fWin(); $('baruH').textContent = 'Kegiatan terbaru · ' + (fDays >= 9999 ? 'semua tanggal' : dTxt(w.a) + ' – ' + dTxt(w.b));
  window.__bgroups = [...g.values()];
  $('baruL').innerHTML = window.__bgroups.length ? window.__bgroups.map((o, gi) => {
    const ids = [...new Set(o.list.map(p => (fLink(p) || {}).id).filter(Boolean))], ts = o.list.map(p => jam(p.w)).filter(Boolean).sort();
    return '<div class="k"><div class="kh"><b>' + esc(o.d || 'Tanpa keterangan') + '</b><span>' + dTxt(o.day, true) + (ts.length ? ' · ' + ts[0] + (ts[ts.length - 1] !== ts[0] ? '–' + ts[ts.length - 1] : '') : '') + ' · ' + esc(ids.join(', ') || 'titik GPS') + ' · ' + [...new Map(o.list.map(p => [fNorm(p.n), p.n])).values()].map(tagOrang).join(' ') + ' · ' + o.list.length + ' foto</span></div><div class="ph">' +
      o.list.slice(0, 8).map((p, i) => fImg(p, 240, 'data-g="' + gi + '" data-i="' + i + '"')).join('') + '</div>' + (ids[0] ? '<button class="btn sm" style="margin-top:6px" data-go="' + esc(ids[0]) + '">Lihat di peta</button>' : '') + '</div>';
  }).join('') : '<p class="sm">Belum ada foto pada rentang tanggal ini. Ubah tanggal/rentang di bar atas peta.</p>';
}
$('baruL').addEventListener('click', e => {
  if (e.target.closest('[data-org]')) return;
  const im = e.target.closest('[data-g]'); if (im) { lbOpen(window.__bgroups[+im.dataset.g].list, +im.dataset.i); return; }
  const b = e.target.closest('[data-go]'); if (b) { const o = byId.get(b.dataset.go.toLowerCase()); $('baru').hidden = true; if (o) { showLayerOf(o); map.setView(o.ll, 19); setTimeout(() => o.layer && o.layer.openPopup(), 300); } }
});
$('bBaru').onclick = () => { if (!C.FOTO_URL) { toast('Fitur foto belum aktif. Isi FOTO_URL di js/config.js.'); return; } baruRender(); $('baru').hidden = false; };
$('baruX').onclick = () => { $('baru').hidden = true; };

/* ----- Kontributor ----- */
const tagOrang = n => '<button type="button" class="chip org" data-org="' + esc(n || '') + '" title="Lihat semua foto ' + esc(n || 'tanpa nama') + '">' + esc(n || 'Tanpa nama') + '</button>';
const inisial = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const titikFoto = p => { const l = fLink(p); return l ? l.id : 'GPS ' + p.lat.toFixed(4) + ', ' + p.lng.toFixed(4); };
/* Nama yang sama dengan beda huruf besar/kecil atau spasi dihitung satu orang; ditampilkan menurut unggahan terakhir. */
function orangList() {
  const m = new Map(); [...FOTOS].sort(fSort).forEach(p => { const k = fNorm(p.n); if (!m.has(k)) m.set(k, {k, n: String(p.n || 'Tanpa nama').trim(), list: []}); m.get(k).list.push(p); });
  return [...m.values()].map(o => ({...o, titik: new Set(o.list.map(titikFoto)).size, hari: new Set(o.list.map(p => p.day)).size})).sort((a, b) => b.list.length - a.list.length || b.titik - a.titik || a.n.localeCompare(b.n, 'id'));
}
function topRender() {
  const L5 = orangList(), max = L5.length ? L5[0].list.length : 1;
  $('topList').innerHTML = L5.length ? L5.slice(0, 5).map((o, i) => '<button type="button" class="tk" data-org="' + esc(o.n) + '"><b class="no n' + (i + 1) + '">' + (i + 1) + '</b><span class="av">' + esc(inisial(o.n)) + '</span><span class="tkn"><b>' + esc(o.n) + '</b><small>' + fmt(o.titik) + ' titik · ' + fmt(o.hari) + ' hari</small><span class="bar"><i style="width:' + (o.list.length / max * 100) + '%"></i></span></span><span class="tkj"><b>' + fmt(o.list.length) + '</b><small>foto</small></span></button>').join('') : '<p class="sm">Belum ada foto yang diunggah.</p>';
  $('topSemua').hidden = !L5.length; $('topSemua').textContent = 'Lihat semua kontributor (' + fmt(L5.length) + ')';
}
$('topSemua').onclick = () => galOpen({grup: 'orang'});
document.addEventListener('click', e => { const b = e.target.closest('[data-org]'); if (b) galOpen({org: fNorm(b.dataset.org)}); });

/* ----- Galeri foto ----- */
const GAL = {org: '', jenis: '', bulan: '', grup: 'tgl', cari: '', batas: 120}, galGrup = {
  tgl: p => [p.day, dTxt(p.day, true)], orang: p => [fNorm(p.n), String(p.n || 'Tanpa nama').trim()], jenis: p => [jenisKey(p.j), JN[jenisKey(p.j)]], lokasi: p => { const t = titikFoto(p); return [t, t]; }
};
let galTampil = [];
const blnTxt = b => new Date(b + '-15T00:00:00Z').toLocaleDateString('id-ID', {month: 'long', year: 'numeric', timeZone: 'UTC'});
function galOpen(o) {
  if (!C.FOTO_URL) { toast('Fitur foto belum aktif.'); return; }
  Object.assign(GAL, {org: '', jenis: '', bulan: '', grup: 'tgl', cari: '', batas: 120}, o || {});
  $('lb').hidden = true; $('baru').hidden = true; map.closePopup(); $('gal').hidden = false; $('galC').value = GAL.cari; galRender(); $('galL').scrollTop = 0;
}
function galRender() {
  const semua = [...FOTOS].sort(fSort), org = orangList(), isi = (id, awal, L, v) => { $(id).innerHTML = '<option value="">' + awal + '</option>' + L.map(([k, n]) => '<option value="' + esc(k) + '">' + esc(n) + '</option>').join(''); $(id).value = v; };
  isi('galO', 'Semua kontributor', org.map(o => [o.k, o.n + ' (' + o.list.length + ')']), GAL.org);
  isi('galJ', 'Semua pekerjaan', JENIS.filter(x => semua.some(p => jenisKey(p.j) === x[0])).map(x => [x[0], x[1]]), GAL.jenis);
  isi('galB', 'Semua bulan', [...new Set(semua.map(p => p.day.slice(0, 7)))].sort().reverse().map(b => [b, blnTxt(b)]), GAL.bulan);
  document.querySelectorAll('#galG [data-grup]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.grup === GAL.grup)));
  const q = fNorm(GAL.cari), L0 = semua.filter(p => (!GAL.org || fNorm(p.n) === GAL.org) && (!GAL.jenis || jenisKey(p.j) === GAL.jenis) && (!GAL.bulan || p.day.startsWith(GAL.bulan)) && (!q || fNorm([p.d, p.n, p.j, titikFoto(p)].join(' ')).includes(q)));
  const o = GAL.org && org.find(x => x.k === GAL.org); $('galP').hidden = !o;
  if (o) $('galP').innerHTML = '<span class="av">' + esc(inisial(o.n)) + '</span><div><b>' + esc(o.n) + '</b><small>' + fmt(o.list.length) + ' foto · ' + fmt(o.titik) + ' titik · ' + fmt(o.hari) + ' hari · terakhir ' + esc(dTxt(o.list[0].day)) + '</small></div><button type="button" class="btn sm" id="galSm">Semua kontributor</button>';
  if (o) $('galSm').onclick = () => { GAL.org = ''; GAL.batas = 120; galRender(); };
  const m = new Map(), f = galGrup[GAL.grup]; L0.forEach(p => { const [k, n] = f(p); if (!m.has(k)) m.set(k, {n, list: []}); m.get(k).list.push(p); });
  let G2 = [...m.values()]; if (GAL.grup !== 'tgl') G2.sort((a, b) => b.list.length - a.list.length || a.n.localeCompare(b.n, 'id'));
  galTampil = G2.flatMap(g => g.list); let n = 0;
  $('galN').textContent = fmt(L0.length) + (L0.length === semua.length ? ' foto' : ' dari ' + fmt(semua.length) + ' foto');
  $('galL').innerHTML = (L0.length ? G2.map(g => { if (n >= GAL.batas) return ''; const awal = n, tl = g.list.slice(0, GAL.batas - n); n += g.list.length;
    return '<section class="gs"><h4><span>' + esc(g.n) + '</span><small>' + fmt(g.list.length) + ' foto</small></h4><div class="gg">' + tl.map((p, i) => '<button type="button" class="gt" data-gi="' + (awal + i) + '"><img src="' + drv(p.id, 400) + '" alt="' + esc(p.d || p.j || 'Foto') + '" loading="lazy" referrerpolicy="no-referrer"><span class="gc"><b><i style="background:' + JW[jenisKey(p.j)] + '"></i><span>' + esc(titikFoto(p)) + '</span></b><small>' + esc(GAL.grup === 'orang' || GAL.org ? dTxt(p.day) : p.n || '') + ' · ' + jam(p.w) + '</small></span></button>').join('') + '</div></section>'; }).join('') + (galTampil.length > GAL.batas ? '<button type="button" class="btn" id="galLg">Tampilkan lebih banyak</button>' : '')
    : '<div class="gk"><b>' + (semua.length ? 'Tidak ada foto yang cocok' : 'Belum ada foto') + '</b><p class="sm">' + (semua.length ? 'Ubah saringan atau kata kunci.' : 'Foto yang diunggah akan tampil di sini.') + '</p></div>');
  const lg = $('galLg'); if (lg) lg.onclick = () => { const s = $('galL').scrollTop; GAL.batas += 120; galRender(); $('galL').scrollTop = s; };
}
[['galO', 'org'], ['galJ', 'jenis'], ['galB', 'bulan']].forEach(([id, k]) => { $(id).onchange = () => { GAL[k] = $(id).value; GAL.batas = 120; galRender(); $('galL').scrollTop = 0; }; });
$('galG').onclick = e => { const b = e.target.closest('[data-grup]'); if (b) { GAL.grup = b.dataset.grup; GAL.batas = 120; galRender(); $('galL').scrollTop = 0; } };
let galT = 0; $('galC').oninput = () => { clearTimeout(galT); galT = setTimeout(() => { GAL.cari = $('galC').value; GAL.batas = 120; galRender(); }, 180); };
$('galL').addEventListener('click', e => { const b = e.target.closest('[data-gi]'); if (b) lbOpen(galTampil, +b.dataset.gi); });
$('bGaleri').onclick = () => galOpen(); $('galX').onclick = () => { $('gal').hidden = true; };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('gal').hidden && $('lb').hidden) $('gal').hidden = true; }, true);

/* ----- Unggah foto ----- */
let fFiles = [], fGps = null, fBusy = false;
const WM_LOGO = new Image(); WM_LOGO.src = 'img/logo_jo.png';
function openUp(id) {
  if (TAMU) { toast('Mode lihat saja: masuk dengan kode akses untuk mengunggah foto'); return; }
  if (!C.FOTO_URL) { toast('Fitur foto belum aktif. Isi FOTO_URL di js/config.js (lihat panduan setup).'); return; }
  map.closePopup(); if (mOn) msrSet(false);
  const t = ymd(new Date()); $('fTgl').max = t; $('fTgl').min = dPlus(t, -60); $('fTgl').value = t;
  $('fNama').value = LS('nama'); $('fPin').value = LS('pin'); $('fMsg').textContent = '';
  $('fId').value = id || ''; if (id) document.querySelector('input[name=fsrc][value=id]').checked = true;
  $('up').hidden = false; fLoc(); fRefresh();
}
function fClose() { if (fBusy) return; $('up').hidden = true; fFiles = []; fThumbs(); }
function fTitik() { const v = $('fId').value.trim().toLowerCase(); return v ? byId.get(v) || null : null; }
function fRefresh(failed) {
  const q = fTitik(); $('fIdN').textContent = q ? q.id : '(isi ID di atas)';
  if (fGps) $('fLs').textContent = 'GPS didapat: ' + fGps.lat.toFixed(6) + ', ' + fGps.lng.toFixed(6) + ' · akurasi ±' + fGps.acc + ' m' + (fGps.acc > C.AKURASI_PERINGATAN_M ? ' — akurasi rendah, coba ulangi di tempat terbuka.' : '');
  else if (failed) $('fLs').textContent = 'GPS tidak tersedia. Aktifkan GPS & izin lokasi, atau isi ID titik lalu pilih "Koordinat titik".';
}
function fLoc() {
  fGps = null; $('fLs').textContent = 'Mencari lokasi GPS…';
  if (!navigator.geolocation) { fRefresh(true); return; }
  navigator.geolocation.getCurrentPosition(p => { fGps = {lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy)}; fRefresh(); }, () => { fGps = null; fRefresh(true); }, {enableHighAccuracy: true, timeout: 20000, maximumAge: 0});
}
function fThumbs() {
  const w = $('fTh'); w.innerHTML = ''; $('fTip').hidden = !fFiles.length;
  fFiles.forEach((f, i) => { const d = document.createElement('div'), im = new Image(), b = document.createElement('button'); im.src = URL.createObjectURL(f); im.alt = 'Lihat foto ' + (i + 1); im.tabIndex = 0; im.setAttribute('role', 'button'); im.onclick = () => pvShow(i); im.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pvShow(i); } }; b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', 'Hapus foto'); b.onclick = () => { fFiles.splice(i, 1); fThumbs(); }; d.append(im, b); if (f._cam) { const s = document.createElement('span'); s.className = 'wm'; s.textContent = 'WM'; d.append(s); } w.append(d); });
}
function fAdd(list) {
  let skip = 0; [...list].forEach(f => { if (!/^image\//.test(f.type)) { skip++; return; } if (fFiles.length >= C.FOTO_MAKS) { skip++; return; } fFiles.push(f); });
  if (skip) toast(skip + ' berkas dilewati (bukan gambar atau melebihi ' + C.FOTO_MAKS + ' foto)'); fThumbs();
}
$('fCam').onclick = () => $('fFc').click(); $('fGal').onclick = () => $('fFg').click();
$('fFc').onchange = e => {
  const now = Date.now(), fs = [...e.target.files];
  fs.forEach(f => { const baru = !f.lastModified || Math.abs(now - f.lastModified) < 5 * 60 * 1000; if (baru) { f._cam = true; f._t = new Date(now); f._gps = fGps ? {...fGps} : null; } });
  fAdd(fs); e.target.value = '';
  // ambil GPS segar tepat setelah memotret; simpan yang akurasinya lebih baik
  if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { const g = {lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy)}; fGps = g; fs.forEach(f => { if (f._cam && (!f._gps || g.acc <= f._gps.acc)) f._gps = g; }); fRefresh(); }, () => {}, {enableHighAccuracy: true, timeout: 15000, maximumAge: 0});
};
$('fFg').onchange = e => { fAdd(e.target.files); e.target.value = ''; };
$('fId').oninput = () => fRefresh(); $('fRe').onclick = fLoc; $('upX').onclick = fClose; $('fBatal').onclick = fClose; $('fKirim').onclick = fKirim;
$('bFoto').onclick = () => openUp();
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('prg').hidden) pgTutup(); else if (!$('pv').hidden) pvTutup(); else if (!$('up').hidden) fClose(); });

/* Baca koordinat GPS dari EXIF JPEG (tanpa pustaka luar). */
async function exifGps(file) {
  try {
    const buf = await file.slice(0, 256 * 1024).arrayBuffer(), v = new DataView(buf);
    if (v.getUint16(0) !== 0xFFD8) return null;
    let o = 2;
    while (o < v.byteLength - 4) {
      const mk = v.getUint16(o), len = v.getUint16(o + 2);
      if (mk === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) {
        const t = o + 10, le = v.getUint16(t) === 0x4949, u16 = p => v.getUint16(p, le), u32 = p => v.getUint32(p, le);
        const ifd = (p, tag) => { const n = u16(p); for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; if (u16(e) === tag) return e; } return null; };
        const g = ifd(t + u32(t + 4), 0x8825); if (!g) return null;
        const gp = t + u32(g + 8), rat = e => { const p = t + u32(e + 8); return [0, 1, 2].map(i => u32(p + i * 8) / u32(p + i * 8 + 4)); };
        const ref = e => String.fromCharCode(v.getUint8(e + 8)), eLat = ifd(gp, 2), eLng = ifd(gp, 4), rLat = ifd(gp, 1), rLng = ifd(gp, 3);
        if (!eLat || !eLng) return null;
        const dd = a => a[0] + a[1] / 60 + a[2] / 3600;
        let lat = dd(rat(eLat)), lng = dd(rat(eLng)); if (rLat && ref(rLat) === 'S') lat = -lat; if (rLng && ref(rLng) === 'W') lng = -lng;
        return isFinite(lat) && isFinite(lng) && (lat || lng) ? {lat, lng} : null;
      }
      o += 2 + len;
    }
  } catch (e) {}
  return null;
}
/* Perkecil + kompres + watermark, hasil base64 JPEG. */
async function fKanvas(file, wm) {
  let bm; try { bm = await createImageBitmap(file, {imageOrientation: 'from-image'}); } catch (e) { bm = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
  const w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight, k = Math.min(1, C.FOTO_SISI_PX / Math.max(w, h)), c0 = document.createElement('canvas');
  let c = c0; c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  if (wm) { try { await Promise.all([document.fonts.load('700 30px Geist'), document.fonts.load('500 30px Geist')]); } catch (e) {} c = wmGambar(c, wm); }
  return c;
}
async function fKecil(file, wm) {
  const c = await fKanvas(file, wm), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
  return await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = no; fr.readAsDataURL(blob); });
}
/* Lokasi di watermark: titik yang diisi petugas, kalau kosong manhole terdekat dalam radius kait. */
function wmLokasi(q, gps) {
  const nm = o => o.t === 'pipa' && o.dari && o.ke ? o.dari + ' – ' + o.ke : o.id;
  if (q) return nm(q) + ', ' + C.WILAYAH;
  let r = null, best = C.RADIUS_KAIT_M; if (gps) { const g = L.latLng(gps.lat, gps.lng); byId.forEach(o => { if (o.t !== 'mh') return; const d = g.distanceTo(o.ll); if (d < best) { best = d; r = o; } }); }
  return (r ? 'Dekat ' + r.id + ', ' : '') + C.WILAYAH;
}
/* Watermark: pita yang DITEMPEL di bawah foto (kanvas dipanjangkan), jadi tidak ada bagian foto yang tertutup.
   Ukuran memakai satuan rancangan selebar 1672, lalu diskalakan ke lebar foto. Mengembalikan kanvas baru. */
function wmGambar(foto, wm) {
  const W = 1672, k = foto.width / W, F = 'Geist,Arial,"Helvetica Neue",Roboto,sans-serif', KN = '#ffd200', PT = '#fff', c = document.createElement('canvas'), g = c.getContext('2d');
  const fnt = (px, b) => b + ' ' + px + 'px ' + F;
  const muat = (t, x, y, maxW, px, b, warna) => { let s = px; g.font = fnt(s, b); const w = g.measureText(t).width; if (w > maxW) { s = Math.max(px * .78, px * maxW / w); g.font = fnt(s, b); } while (g.measureText(t).width > maxW && t.length > 2) t = t.replace(/…$/, '').slice(0, -1).trimEnd() + '…'; g.fillStyle = warna; g.fillText(t, x, y); };
  const bungkus = (t, maxW, n) => { const out = []; let s = ''; for (const w of t.split(/\s+/)) { const u = s ? s + ' ' + w : w; if (g.measureText(u).width > maxW && s) { out.push(s); s = w; } else s = u; } if (s) out.push(s); if (out.length > n) { out.length = n; out[n - 1] += ' …'; } return out; };
  const XA = 404, LA = 660, XB = 1190, LB = 450;               // kolom teks kiri & kanan: posisi dan lebar
  g.font = fnt(22, 500); const ket = wm.ket ? bungkus(wm.ket, LA - 30, 2) : [], H = 130 + ket.length * 26, Hp = Math.round(H * k);
  c.width = foto.width; c.height = foto.height + Hp;            // mengubah ukuran mengosongkan kanvas, jadi foto digambar sesudahnya
  g.drawImage(foto, 0, 0);
  g.save(); g.translate(0, foto.height); g.scale(k, Hp / H); g.textBaseline = 'alphabetic';
  g.fillStyle = '#001f6b'; g.fillRect(0, 0, W, H);
  // blok logo
  g.fillStyle = '#fff'; g.fillRect(0, 0, 300, H); g.fillStyle = KN; g.fillRect(300, 0, 8, H);
  if (WM_LOGO.naturalWidth) { const lh = 88, lw = lh * WM_LOGO.naturalWidth / WM_LOGO.naturalHeight; g.drawImage(WM_LOGO, (300 - lw) / 2, (H - lh) / 2, lw, lh); }
  // garis pembagi
  g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(1098, 14, 2, H - 28); g.fillRect(340, 68, 724, 1.5); g.fillRect(1134, 68, 506, 1.5);
  // ikon
  const ik = (d, x, y, s, isi) => { g.save(); g.translate(x, y); g.scale(s / 24, s / 24); const p = new Path2D(d); if (isi) { g.fillStyle = PT; g.fill(p, 'evenodd'); } else { g.strokeStyle = PT; g.lineWidth = 2.200; g.lineCap = g.lineJoin = 'round'; g.stroke(p); } g.restore(); };
  ik('M12 1a8 8 0 0 0-8 8c0 5.6 8 14 8 14s8-8.4 8-14a8 8 0 0 0-8-8zM12 5.8a3.2 3.2 0 1 1 0 6.4a3.2 3.2 0 1 1 0-6.4z', 344, 15, 38, 1);
  ik('M9.5 4.5h5v7h1.2V5.3A7.5 7.5 0 0 1 19.7 12v3H4.3v-3a7.5 7.5 0 0 1 4-6.700v6.200h1.200zM2.500 16.500h19v2.600h-19z', 344, 79, 38, 1);
  ik('M7 1.800v4M17 1.800v4M3.500 4.500h17v16h-17zM3.500 9.500h17M8 13.500h.01M12 13.500h.01M16 13.500h.01M8 17h.01M12 17h.01M16 17h.01', 1137, 17, 34);
  ik('M8 4.500h8l1.600 3H21a1.500 1.500 0 0 1 1.500 1.500v10a1.500 1.500 0 0 1-1.500 1.500H3A1.500 1.500 0 0 1 1.500 19V9A1.500 1.500 0 0 1 3 7.500h3.400zM12 9.200a4.600 4.600 0 1 0 0 9.200a4.600 4.600 0 1 0 0-9.200zM12 11.600a2.200 2.200 0 1 1 0 4.400a2.200 2.200 0 1 1 0-4.400z', 1136, 80, 36, 1);
  // teks
  const t = wm.t, tgl = t.toLocaleDateString('id-ID', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: C.TZ}), jam = t.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: C.TZ}).replace(/\./g, ':');
  const arah = (v, p, n) => Math.abs(v).toFixed(6) + '° ' + (v < 0 ? n : p);
  muat(wm.lokasi, XA, 32, LA, 26, 700, PT);
  muat(wm.gps ? arah(wm.gps.lat, 'N', 'S') + ', ' + arah(wm.gps.lng, 'E', 'W') + (wm.gps.acc ? ' (±' + wm.gps.acc + ' m)' : '') : 'Koordinat tidak tersedia', XA, 58, LA, 22, 500, PT);
  muat(tgl, XB, 32, LB, 26, 700, PT); muat(jam + ' WIB', XB, 58, LB, 22, 500, PT);
  muat('Pekerjaan', XA, 90, LA, 18, 600, KN); muat(wm.jenis || '-', XA, 115, LA, 26, 700, PT);
  g.font = fnt(22, 500); g.fillStyle = PT; ket.forEach((s, i) => g.fillText(s, XA, 141 + i * 26));
  muat('Kontributor', XB, 90, LB, 18, 600, KN); muat(wm.nama || '-', XB, 115, LB, 26, 700, PT);
  g.restore(); return c;
}
/* Data watermark menurut isian formulir saat ini (hanya foto dari tombol Ambil foto). */
function fWm(f) {
  if (!f._cam) return null;
  const src = (document.querySelector('input[name=fsrc]:checked') || {}).value, gps = f._gps || (src === 'gps' ? fGps : null);
  return {t: f._t, gps, jenis: $('fJenis').value, ket: $('fKet').value.trim(), nama: $('fNama').value.trim(), lokasi: wmLokasi(fTitik(), gps)};
}
/* ----- Pratinjau sebelum diunggah ----- */
let pvI = 0, pvU = '', pvN = 0;
async function pvShow(i, arah) {
  if (!fFiles.length) { pvTutup(); return; }
  pvI = (i + fFiles.length) % fFiles.length; const f = fFiles[pvI], n = ++pvN;
  $('pv').hidden = false; $('pvC').textContent = (pvI + 1) + ' / ' + fFiles.length; $('pvP').disabled = $('pvM').disabled = fFiles.length < 2; $('pv').classList.add('muat');
  $('pvT').textContent = f._cam ? 'Tampilan ini sama dengan yang akan diunggah.' : 'Foto dari galeri diunggah tanpa watermark.';
  try {
    const c = await fKanvas(f, fWm(f)), b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); if (n !== pvN || $('pv').hidden) return;
    const lamaU = pvU; if (lamaU) setTimeout(() => URL.revokeObjectURL(lamaU), 600); pvU = URL.createObjectURL(b); const im = relTampil($('pvS'), pvU, arah || 0, 'Pratinjau foto'); await im.decode().catch(() => {});
  } catch (e) { if (n === pvN) $('pvT').textContent = 'Foto ini tidak bisa dibaca. Hapus lalu pilih foto lain.'; }
  if (n === pvN) $('pv').classList.remove('muat');
}
function pvTutup() { pvN++; $('pv').hidden = true; $('pvS').innerHTML = ''; if (pvU) { URL.revokeObjectURL(pvU); pvU = ''; } }
$('pvP').onclick = () => pvShow(pvI - 1, -1); $('pvM').onclick = () => pvShow(pvI + 1, 1); relUsap($('pvS'), s => { pvShow(pvI + s, s); }, () => fFiles.length > 1); $('pvX').onclick = pvTutup;
$('pvH').onclick = () => { fFiles.splice(pvI, 1); fThumbs(); pvShow(Math.min(pvI, fFiles.length - 1)); };
async function fKirim() {
  if (fBusy || TAMU) return;
  const m = $('fMsg'), nama = $('fNama').value.trim(), pin = $('fPin').value.trim(), tg = $('fTgl').value, src = (document.querySelector('input[name=fsrc]:checked') || {}).value, q = fTitik();
  const ket = $('fKet').value.trim(), jenis = $('fJenis').value;
  if (!nama) { m.textContent = 'Isi nama kontributor.'; return; }
  if (!pin) { m.textContent = 'Isi kode unggah.'; return; }
  if (!fFiles.length) { m.textContent = 'Pilih atau ambil foto dulu.'; return; }
  if ($('fId').value.trim() && !q) { m.textContent = 'ID titik tidak ditemukan. Kosongkan atau pilih dari daftar.'; return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tg)) { m.textContent = 'Isi tanggal foto.'; return; }
  if (src === 'gps' && !fGps) { m.textContent = 'GPS belum didapat. Tekan "Ambil ulang GPS", atau pilih "Koordinat titik".'; return; }
  if (src === 'id' && !q) { m.textContent = 'Isi ID titik yang valid untuk memakai koordinat titik.'; return; }
  fBusy = true; $('fKirim').disabled = true; m.textContent = '';
  let ok = 0, noShare = false, lastPt = null;
  const total = fFiles.length;
  pgMulai(total);
  try {
    // kode dicek lebih dulu tanpa foto, supaya petugas langsung tahu bila salah
    if ((await fPost({kode_akses: pin})).pesan === SALAH) throw {kode: true};
    LS('nama', nama); LS('pin', pin);
    for (let i = 0; i < total; i++) {
      const f0 = fFiles[0]; pgFoto(i, total, f0);
      let pt, akur = '', sumber;
      if (src === 'id') { pt = {lat: q.ll[0], lng: q.ll[1]}; sumber = 'titik ' + q.id; }
      else if (src === 'exif') { const ex = await exifGps(f0); if (ex) { pt = ex; sumber = 'exif'; } else if (q) { pt = {lat: q.ll[0], lng: q.ll[1]}; sumber = 'titik ' + q.id + ' (EXIF kosong)'; } else if (fGps) { pt = fGps; akur = fGps.acc; sumber = 'gps (EXIF kosong)'; } else throw new Error('Foto "' + f0.name + '" tidak punya GPS di EXIF. Isi ID titik atau pakai GPS.'); }
      else { const g = f0._gps || fGps; pt = g; akur = g.acc; sumber = 'gps'; }
      const wm = fWm(f0);
      const b64 = await fKecil(f0, wm);
      pgKirim(i, total, b64.length);
      const j = await fPost({kode_akses: pin, nama, kode: q ? q.id : '', tanggal: tg, jenis, keterangan: ket, lat: pt.lat, lng: pt.lng, akurasi: akur, sumber, foto: b64});
      if (!j.ok) throw j.pesan === SALAH ? {kode: true} : new Error(j.pesan || 'Server menolak unggahan');
      if (j.bagikan === false) noShare = true; ok++; lastPt = pt; fFiles.shift(); fThumbs(); await pgTiba(ok, total, b64.length);
    }
    $('fKet').value = ''; fBusy = false; fClose();
    pgAkhir('ok', ok + ' foto berhasil diunggah', noShare ? 'Berbagi folder Drive gagal, sehingga gambar belum tampil di peta. Hubungi admin.' : 'Foto sudah tersimpan dan tampil di peta.');
    if (!noShare) PG.tutup = setTimeout(pgTutup, 2500);
    if (tg < fWin().a || tg > fWin().b) { fDate = tg; $('dTgl').value = tg; }
    loadFoto(); if (lastPt) map.setView([lastPt.lat, lastPt.lng], Math.max(map.getZoom(), 18));
  } catch (e) {
    const sudah = ok ? ' ' + ok + ' foto sudah terunggah, ' + fFiles.length + ' belum.' : '';
    if (e && e.kode) pgAkhir('salah', 'Kode unggah salah', 'Foto belum diunggah. Periksa kode unggah, lalu coba lagi.' + sudah, () => { $('fPin').value = ''; $('fPin').focus(); });
    else pgAkhir('gagal', 'Unggahan gagal', (e instanceof TypeError ? 'Koneksi internet terputus atau server tidak terjangkau.' : (e && e.message) || String(e)) + sudah);
  } finally { fBusy = false; $('fKirim').disabled = false; }
}
/* ----- Pop up proses unggah -----
   Apps Script tidak menerima permintaan preflight, jadi byte terkirim tidak bisa dipantau langsung.
   Selama satu foto dikirim, bar bergerak menurut perkiraan waktu; tiap foto baru dihitung penuh setelah server menjawab. */
const SALAH = 'Kode akses salah' /* bunyi jawaban server, jangan diubah */, PG = {iv: 0, tutup: 0, t0: 0, aksi: null};
const fPost = d => fetch(C.FOTO_URL, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(d)}).then(r => r.json());
function pgBar(p) { const n = Math.round(p * 100); $('pgI').style.width = n + '%'; $('pgN').textContent = n + '%'; $('pgB').setAttribute('aria-valuenow', n); }
function pgMulai(total) {
  clearInterval(PG.iv); clearTimeout(PG.tutup); PG.aksi = null;
  $('prg').className = 'ov jalan'; $('prg').hidden = false; $('pgH').textContent = 'Mengunggah foto'; $('pgT').textContent = 'Memeriksa kode unggah…'; $('pgC').textContent = total + ' foto'; $('pgF').removeAttribute('src'); pgBar(0);
}
function pgFoto(i, total, f) { if (PG.url) URL.revokeObjectURL(PG.url); PG.url = URL.createObjectURL(f); $('pgF').src = PG.url; $('pgC').textContent = 'Foto ' + (i + 1) + ' dari ' + total; $('pgT').textContent = 'Menyiapkan foto…'; pgBar(i / total); }
const pgDasar = n => 1800 + n / 200;   // ms; dikalikan faktor hasil pengukuran di perangkat ini
function pgKirim(i, total, n) {
  const fk = Math.min(8, Math.max(.3, parseFloat(LS('laju')) || 1.3)), kira = pgDasar(n) * fk; PG.t0 = performance.now(); $('pgT').textContent = 'Mengirim ke Google Drive…';
  // garis lurus sampai 95% tepat pada perkiraan selesai, lalu merayap pelan bila server lebih lama dari biasanya
  clearInterval(PG.iv); PG.iv = setInterval(() => { const x = (performance.now() - PG.t0) / kira; pgBar((i + (x < 1 ? .05 + .9 * x : .95 + .04 * (1 - Math.exp(1 - x)))) / total); }, 80);
}
async function pgTiba(ok, total, n) {
  clearInterval(PG.iv); const fk = (performance.now() - PG.t0) / pgDasar(n), lama = parseFloat(LS('laju')); LS('laju', (lama ? lama * .4 + fk * .6 : fk).toFixed(3));
  $('pgT').textContent = 'Foto ' + ok + ' tersimpan'; pgBar(ok / total); await new Promise(r => setTimeout(r, ok === total ? 550 : 250));
}
function pgAkhir(jenis, judul, teks, aksi) { clearInterval(PG.iv); PG.aksi = aksi || null; $('prg').className = 'ov ' + jenis; $('pgH').textContent = judul; $('pgT').textContent = teks; $('pgX').textContent = jenis === 'ok' ? 'Selesai' : jenis === 'salah' ? 'Isi ulang kode' : 'Tutup'; $('pgX').focus(); }
function pgTutup() { if (fBusy) return; clearTimeout(PG.tutup); $('prg').hidden = true; const a = PG.aksi; PG.aksi = null; if (a) a(); }
$('pgX').onclick = pgTutup;

/* ---------- Pasang sebagai aplikasi (PWA) ---------- */
let pwaEv = null;
const pwaJalan = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /Android/i.test(navigator.userAgent);
function pwaTombol() { $('bPasang').hidden = pwaJalan() || !(pwaEv || iOS || droid); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pwaEv = e; pwaTombol(); });
addEventListener('appinstalled', () => { pwaEv = null; $('bPasang').hidden = true; toast('WEBGIS sudah terpasang di layar utama'); });
$('bPasang').onclick = async () => {
  if (pwaEv) { const e = pwaEv; pwaEv = null; e.prompt(); await e.userChoice.catch(() => {}); pwaTombol(); return; }
  $('psIos').hidden = !iOS; $('psDroid').hidden = iOS; $('pasang').hidden = false;
};
$('psX').onclick = $('psOk').onclick = () => { $('pasang').hidden = true; };
pwaTombol();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- Panduan singkat ---------- */
const TOUR = [
  ['Selamat datang di WEBGIS CWIS-05', 'Peta ini menampilkan jalur pipa dan manhole proyek beserta foto dokumentasi semua jenis pekerjaan lapangan — galian pipa, jacking, manhole, sambungan rumah, test pit, pengembalian kondisi, K3 — yang terikat ke titik GPS.'],
  ['Cari & lihat titik', 'Ketik ID manhole (mis. MH-3473) atau ruas pipa (mis. P0329) di kolom cari, lalu Enter. Klik manhole atau jalur pipa di peta untuk melihat detail (panjang ruas, manhole ujung), foto, dan tombol navigasi.'],
  ['Aktivitas lapangan', 'Panel Aktivitas lapangan merangkum foto per jenis pekerjaan pada rentang tanggal terpilih. Klik satu jenis untuk menampilkan fotonya saja di peta. Warna penanda foto mengikuti jenis pekerjaan.'],
  ['Unggah foto', 'Tekan tombol Foto, pilih jenis pekerjaan, lalu ambil foto dengan kamera di lokasi — koordinat GPS HP dan watermark otomatis ditambahkan. Untuk foto dari galeri, isi ID manhole/ruas agar foto menempel ke lokasi itu.'],
  ['Foto per tanggal', 'Bar di atas peta mengatur tanggal dan rentang foto yang tampil. Tombol Terbaru membuka daftar kegiatan beserta fotonya. Menu Galeri menampilkan semua foto, bisa dikelompokkan dan disaring; ketuk nama kontributor untuk melihat fotonya.']
];
let tI = 0;
function tourShow() { $('tH').textContent = TOUR[tI][0]; $('tB').innerHTML = '<p>' + esc(TOUR[tI][1]) + '</p>'; $('tN').textContent = (tI + 1) + ' / ' + TOUR.length; $('tPrev').disabled = tI === 0; $('tNext').textContent = tI === TOUR.length - 1 ? 'Selesai' : 'Berikutnya'; }
function tourOpen() { tI = 0; $('tour').hidden = false; tourShow(); }
function tourClose() { $('tour').hidden = true; LS('tour', '1'); }
$('tNext').onclick = () => { if (tI === TOUR.length - 1) tourClose(); else { tI++; tourShow(); } };
$('tPrev').onclick = () => { if (tI) { tI--; tourShow(); } };
$('tSkip').onclick = tourClose; $('bPanduan').onclick = tourOpen;
})();
