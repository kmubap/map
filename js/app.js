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
/* Mode lihat saja (masuk sebagai tamu): tanpa unggah dan tanpa download; foto tidak bisa diklik kanan, disalin, ditarik, atau dicetak. */
let TAMU = false;
/* Kode dari halaman awal. Dikirim otomatis bersama foto dan progress supaya server tetap menolak kiriman orang luar; tidak disimpan di perangkat. */
let KODE = ''; try { localStorage.removeItem('c05_pin'); } catch (e) {}
/* Foto kecil. Saat mode lihat saja gambar dibungkus agar klik/tekan lama tidak pernah mengenai gambarnya. */
const fImg = (p, w, atr) => { const nm = esc('Buka foto ' + dTxt(p.day) + (p.d ? ', ' + p.d : '')), im = '<img src="' + drv(p.id, w) + '" alt="' + (TAMU ? '' : nm) + '" loading="lazy" referrerpolicy="no-referrer"'; atr += ' role="button" tabindex="0"' + (TAMU ? ' aria-label="' + nm + '"' : ''); return TAMU ? '<span class="fs" ' + atr + '>' + im + ' draggable="false"></span>' : im + ' ' + atr + '>'; };
function modeTamu() {
  TAMU = true; document.documentElement.classList.add('tamu');
  TOUR[3][1] = TOUR[3][1].replace(/ Untuk mengisi[^.]*\./, ''); TOUR[4] = ['Mode lihat saja', 'Anda masuk sebagai tamu, jadi foto hanya dapat dilihat. Untuk mengunggah atau mengunduh foto, tekan tombol Lihat saja di peta lalu masuk dengan kode akses.'];
  $('bFoto').remove(); $('bUnggah').remove(); $('lbD').remove(); $('bKode').hidden = false; $('bKode').onclick = () => location.reload();
  const tolak = e => { if (!e.target.closest || !e.target.closest('input,textarea')) e.preventDefault(); };
  ['contextmenu', 'dragstart', 'copy', 'cut'].forEach(n => document.addEventListener(n, tolak, true));
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['s', 'p'].includes(e.key.toLowerCase())) { e.preventDefault(); toast('Mode lihat saja: foto tidak dapat disimpan atau dicetak'); } }, true);
}
/* Dialog: fokus keyboard masuk ke dialog teratas, bagian lain halaman dinonaktifkan, dan fokus kembali ke tombol asal saat ditutup. */
const ovL = [...document.querySelectorAll('.ov')], ovT = [], ovBuka = () => ovL.some(x => !x.hidden); let kibor = false, popAsal = null;
document.addEventListener('keydown', () => { kibor = true; }, true); document.addEventListener('pointerdown', () => { kibor = false; }, true);
const fokusKe = e => { if (e && e.isConnected && !e.closest('[hidden]') && !e.closest('[inert]')) e.focus({preventScroll: true}); else if (kibor) $('map').focus({preventScroll: true}); };
function ovAtur(M) {
  M.forEach(({target: o}) => { const ada = ovT.findIndex(x => x.o === o);
    if (!o.hidden && ada < 0) ovT.push({o, dari: document.activeElement}); else if (o.hidden && ada >= 0) { const [q] = ovT.splice(ada, 1); o.inert = false; if (!ovT.length || ada === ovT.length) ovAtur.dari = q.dari; } });
  const atas = ovT.length ? ovT[ovT.length - 1].o : null; ['hd', 'wrap'].forEach(i => { $(i).inert = !!atas; }); ovT.forEach(x => { x.o.inert = x.o !== atas; });
  const d = ovAtur.dari; ovAtur.dari = null; if (atas && !atas.contains(document.activeElement)) { if (d && atas.contains(d)) fokusKe(d); else { const c = atas.firstElementChild; c.tabIndex = -1; c.focus({preventScroll: true}); } } else if (!atas && d) fokusKe(d);
}
const ovAmati = new MutationObserver(ovAtur); ovL.forEach(o => ovAmati.observe(o, {attributes: true, attributeFilter: ['hidden']}));
/* Popup yang dibuka lewat keyboard langsung menerima fokus, dan mengembalikannya saat ditutup. */
function popFokus() { const e = document.querySelector('.leaflet-popup-content'); if (!e || !kibor || ovBuka()) return; if (!e.closest('.leaflet-popup').contains(document.activeElement)) popAsal = document.activeElement; const w = e.parentElement; w.tabIndex = -1; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', (e.querySelector('h4') || e).textContent); w.focus({preventScroll: true}); }
const mob = () => matchMedia('(max-width:820px),(max-height:500px)').matches;
let tT; const toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => e.classList.remove('on'), 3200); };

$('judul').innerHTML = '<span class="jp">' + esc(C.JUDUL) + '</span><span class="js">' + esc(C.JUDUL_SINGKAT || C.JUDUL).replace(' ', '<i class="dtl"> ') + '</i></span>'; $('subjudul').textContent = C.SUBJUDUL; document.title = C.JUDUL;

/* ---------- Peta ---------- */
const map = L.map('map', {preferCanvas: true, zoomControl: false, maxZoom: 22, zoomSnap: .5, renderer: L.canvas({tolerance: 6})}).setView(C.PUSAT, C.ZOOM);
L.control.zoom({position: 'topright', zoomInTitle: 'Perbesar', zoomOutTitle: 'Perkecil'}).addTo(map);
map.attributionControl.addAttribution('Alamat © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'); // wajib: alamat watermark memakai data OSM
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
  /* Peta lama baru dilepas setelah gambar peta baru sempat termuat, supaya tidak berkedip kosong. */
  const old = BM[bmNow]; if (old && old.g && old.k !== k) { if (bmReady) setTimeout(() => { if (bmNow !== old.k) map.removeLayer(old.g); }, 700); else map.removeLayer(old.g); }
  bmNow = k; const b = BM[k]; if (!b.g) b.g = L.layerGroup(b.mk()); b.g.addTo(map); LS('bm', k);
  document.querySelectorAll('[data-b]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.b === k)));
  if (bmReady) { restylePipa(); progPeta(); progRender(); legend(); }
}
const bmBtns = cls => BMDEF.map(([k, n, ic]) => '<button class="btn ' + cls + '" type="button" data-b="' + k + '" aria-pressed="false">' + n + '</button>').join('');
$('bm').innerHTML = bmBtns('bmb');
$('bm').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) bmSet(b.dataset.b); });
bmSet(bmNow);
map.createPane('pPipa').style.zIndex = 410; map.createPane('pFoto').style.zIndex = 650;
/* Garis pipa dan titik digambar di SATU kanvas. Bila kanvasnya terpisah, kanvas titik yang di atas menelan semua klik sehingga garis pipa tidak bisa diklik.
   Toleransi klik dilebarkan agar garis mudah dikenai, terutama dengan jari. */
const KV = L.canvas({pane: 'pPipa', tolerance: matchMedia('(pointer:coarse)').matches ? 10 : 6});
const titikAtas = () => { G.ok.eachLayer(l => l.bringToBack()); G.shaft.bringToFront(); G.mh.bringToFront(); G.sr.bringToFront(); };
/* Lambang shaft: segitiga = driving, kotak = arrival, belah ketupat = keduanya. */
const Lambang = L.CircleMarker.extend({_updatePath() {
  const R = this._renderer; if (!R._drawing || this._empty()) return; const c = R._ctx, p = this._point, q = this._radius, j = this.options.j; c.beginPath();
  (j === 'D' ? [[0, -1.25], [1.15, .8], [-1.15, .8]] : j === 'A' ? [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]] : [[0, -1.3], [1.3, 0], [0, 1.3], [-1.3, 0]]).forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](p.x + a * q, p.y + b * q));
  c.closePath(); R._fillStroke(c, this);
}});

/* Popup: di HP disisakan ruang untuk tombol zoom di kanan dan kontrol lain disembunyikan selama popup terbuka. Tingginya selalu dibatasi menurut
   tinggi peta saat itu; bila isinya lebih panjang, isi digulir dan baris tombolnya tetap terlihat di bawah. */
const tataPopup = L.Popup.prototype._updateLayout;
L.Popup.include({_updateLayout() { this.options.maxHeight = Math.max(150, this._map.getSize().y - this.options.autoPanPaddingTopLeft[1] - 72); tataPopup.call(this); }});
/* Saat mengukur jarak, klik pada pipa, manhole, atau penanda foto menambah titik ukur, bukan membuka popup. */
const bukaPopup = L.Layer.prototype._openPopup;
L.Layer.include({_openPopup(e) { if (!mOn) return bukaPopup.call(this, e); if (this instanceof L.Marker) { L.DomEvent.stop(e); mPts.push(this.getLatLng()); msrDraw(); } }});
const KECIL = matchMedia('(max-width:820px),(max-height:500px)').matches;
const POP = {maxWidth: Math.min(340, Math.max(232, innerWidth - 134)), autoPanPaddingTopLeft: [10, KECIL ? 10 : 76], autoPanPaddingBottomRight: [60, 20]};
map.on('popupopen', () => document.body.classList.add('pop')); map.on('popupclose', () => document.body.classList.remove('pop'));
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
/* Warna angka di atas penanda: putih atau gelap, mana yang lebih kontras. */
const terangW = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }, tinta = h => 1.05 / (terangW(h) + .05) >= 4.5 ? '#fff' : '#0b0f17';
let fJ = null; // filter jenis pekerjaan pada foto
$('fJenis').innerHTML = JENIS.map(j => '<option>' + esc(j[1]) + '</option>').join('');

let PIPA, GARIS, MH, SR, FOTOS = [];
const byId = new Map();            // id (huruf kecil) -> {t:'mh'|'sr', id, ll, layer}
const G = {batas: L.featureGroup(), arah: L.featureGroup(), pipa: L.featureGroup(), mh: L.featureGroup(), sr: L.featureGroup(), ok: L.featureGroup(), shaft: L.featureGroup(), foto: L.featureGroup()};
const LY = [
  ['pipa', 'Jalur pipa', true],
  ['arah', 'Arah aliran', true],
  ['batas', 'Batas zona pekerjaan', true],
  ['mh', 'Manhole', true],
  ['shaft', 'Titik shaft', true],
  ['ok', 'Tanda progress', true],
  ['foto', 'Foto dokumentasi pekerjaan', true],
  ['sr', 'Titik SR Rencana', false]
];
const lyOn = (() => { try { return JSON.parse(LS('ly') || '{}'); } catch (e) { return {}; } })();

const BATAS = '#c0392b', jenisPipa = p => p.pipa || C.LAYER_PIPA[p.layer] || 'Pipa';
const pipaColor = c => (c === '#ffffff' && BM[bmNow] && BM[bmNow].terang) ? '#5a6577' : c;
function restylePipa() { G.arah.eachLayer(l => l.setStyle && l.setStyle({color: pipaColor('#ffffff')})); G.pipa.eachLayer(l => l.setStyle && l !== pipaSel && l.setStyle({color: pipaColor(l.feature.properties.layer)})); }
const nearZoomR = () => map.getZoom() >= 18 ? 6 : map.getZoom() >= 16.5 ? 4.5 : map.getZoom() >= 15 ? 3 : 2;

/* Selesai menembus pipa di halaman kode (js/gerbang.js) */
const tiba = window.GATE ? new Promise(r => addEventListener('gerbang:lewat', () => { map.invalidateSize({pan: false}); r(); }, {once: true})) : Promise.resolve();

/* ---------- Data ---------- */
const getJSON = name => window.DATA_INLINE && window.DATA_INLINE[name] ? Promise.resolve(window.DATA_INLINE[name]) : fetch('data/' + name + '.geojson', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(name); return r.json(); });

(window.GATE || Promise.resolve(null)).then(d => { if (d) { if (d.tamu) modeTamu(); KODE = d.kode || ''; delete d.kode; window.DATA_INLINE = d; C.FOTO_URL = d.foto_url || C.FOTO_URL; map.invalidateSize(); } return Promise.all(['pipa', 'manhole', 'sr_rencana'].map(n => getJSON(n).catch(() => ({type: 'FeatureCollection', features: []})))); }).then(([p, m, s]) => {
  /* KMZ mencampur pipa dengan panah arah aliran, garis batas zona, dan coretan detail; hanya 'pipa' yang dihitung sebagai pipa. */
  const jn = (...k) => ({type: 'FeatureCollection', features: p.features.filter(f => k.includes(f.properties.jenis || 'pipa'))});
  PIPA = jn('pipa'); GARIS = {arah: jn('aliran', 'detail'), batas: jn('batas')}; MH = m; SR = s;
  buildMh(); buildPipa(); buildSr(); buildLayers(); zonaBangun(); legend(); ringkas(); progRender(); fillLists(); bmReady = true; window.__petaSiap = true;
  pasLayar(); if (!/^#isi=/.test(location.hash)) tiba.then(() => { pasLayar(); setTimeout(() => { if (!zona) GR.alir(zPipa()); }, 500); });
  if (C.FOTO_URL) { loadFoto(); loadProg(); } else { $('bFoto').title = 'Fitur foto belum aktif (FOTO_URL kosong di js/config.js)'; }
  if (location.hash === '#unggah') openUp();
  /* Tautan dari artefak MAP: #isi=P0300 langsung membuka titiknya */
  const isi = /^#isi=(.+)$/.exec(location.hash), oi = isi && byId.get(decodeURIComponent(isi[1]).toLowerCase());
  if (oi) tiba.then(() => { history.replaceState(null, '', location.pathname + location.search); showLayerOf(oi); map.setView(oi.ll, 19); if (TAMU || !C.FOTO_URL) oi.layer.openPopup(); else progBuka(oi.id); });
  else if (!LS('tour')) tiba.then(() => setTimeout(tourOpen, 500));
});
fetch('data/meta.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).then(j => { if (j && j.updated) $('upd').innerHTML = 'Data diperbarui <b>' + esc(dTxt(ymd(j.updated))) + '</b>'; }).catch(() => {});

/* Jalur pipa bisa diklik: ujung-ujungnya dicocokkan ke manhole terdekat (≤ 4 m) agar tampil "MH-A – MH-B". */
let pipaSel = null;
/* ---------- Filter zona pekerjaan ----------
   Zona tiap ruas berasal dari rekap ruas manhole per zona; manhole di perbatasan ikut kedua zonanya. 0 = semua zona. */
let zona = 0; const ZL = [], zCocok = z => !zona || (z || []).includes(zona), dihitung = f => !f.properties.luar /* gambar yang tidak ada di rekap ruas: tampil di peta, tidak dihitung */, zPipa = () => PIPA.features.filter(f => dihitung(f) && zCocok([f.properties.zona]));
const zTambah = (k, l, z) => { ZL.push({k, l, z}); G[k].addLayer(l); };
function zonaSet(z, geser) {
  zona = +z || 0; map.closePopup();
  ZL.forEach(o => { const ada = G[o.k].hasLayer(o.l), mau = zCocok(o.z); if (ada === mau) return; if (!mau) { G[o.k].removeLayer(o.l); return; } if (o.l.setRadius) o.l.setRadius(o.k === 'shaft' ? shR() : nearZoomR()); G[o.k].addLayer(o.l); });
  titikAtas(); restylePipa(); ringkas(); progRender(); legend(); renderFoto(); zonaUi();
  if (geser === false) return;
  if (!zona) { pulang(); return; }
  const b = L.latLngBounds([]); zPipa().forEach(f => f.geometry.coordinates.forEach(c => b.extend([c[1], c[0]]))); if (b.isValid()) GR.muat(b, {padding: [36, 36], maxZoom: 18}, () => GR.alir(zPipa()));
}
function zonaUi() {
  document.querySelectorAll('[data-z]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.z === zona)));
  $('zSel').value = String(zona); $('zSel').classList.toggle('on', !!zona); $('zRing').textContent = zona ? '· Zona ' + zona : '';
}
function zonaBangun() {
  const L0 = [...new Set(PIPA.features.map(f => f.properties.zona).filter(Boolean))].sort(); $('zSec').hidden = $('zSel').hidden = !L0.length;
  $('zBtn').innerHTML = [0, ...L0].map(z => '<button type="button" class="btn zb" data-z="' + z + '">' + (z ? 'Zona ' + z : 'Semua') + '</button>').join('');
  $('zSel').innerHTML = [0, ...L0].map(z => '<option value="' + z + '">' + (z ? 'Zona ' + z : 'Semua zona') + '</option>').join(''); zonaUi();
}
$('zBtn').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) { if (mob()) panelSet(false); zonaSet(b.dataset.z); } });
$('zSel').onchange = e => zonaSet(e.target.value);
/* Foto ikut zona titiknya; foto GPS tanpa titik ikut ruas pipa terdekat (paling jauh 150 m). */
function zFoto(p) {
  if (!zona) return true; const l = fLink(p); if (l && l.z) return zCocok(l.z);
  return zDekat(p) === zona;
}
function zDekat(p) {
  if (p._z === undefined) { let best = 150, z = 0; const kx = 111320 * Math.cos(p.lat * Math.PI / 180); PIPA.features.forEach(f => { const c = f.geometry.coordinates; for (let i = 1; i < c.length; i++) { const ax = (c[i - 1][0] - p.lng) * kx, ay = (c[i - 1][1] - p.lat) * 110574, dx = (c[i][0] - c[i - 1][0]) * kx, dy = (c[i][1] - c[i - 1][1]) * 110574, q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / q)) : 0, d = Math.hypot(ax + t * dx, ay + t * dy); if (d < best) { best = d; z = f.properties.zona; } } }); p._z = z; }
  return p._z;
}
const pipaStyle = f => ({color: pipaColor(f.properties.layer), weight: 3.5, opacity: .95});
function buildPipa() {
  G.pipa.clearLayers(); G.arah.clearLayers(); G.batas.clearLayers();
  L.geoJSON(GARIS.batas, {pane: 'pPipa', renderer: KV, interactive: false, style: {color: BATAS, weight: 2, opacity: .9, dashArray: '8 6'}}).eachLayer(l => G.batas.addLayer(l));
  L.geoJSON(GARIS.arah, {pane: 'pPipa', renderer: KV, interactive: false, style: {color: pipaColor('#ffffff'), weight: 1.5, opacity: .9}}).eachLayer(l => zTambah('arah', l, [l.feature.properties.zona]));
  const mhs = MH.features.map(m => ({id: m.properties.manhole_id, ll: L.latLng(m.geometry.coordinates[1], m.geometry.coordinates[0])}));
  const ujung = c => { const q = L.latLng(c[1], c[0]); let best = 4, r = null; mhs.forEach(m => { const d = q.distanceTo(m.ll); if (d < best) { best = d; r = m.id; } }); return r; };
  L.geoJSON(PIPA, {pane: 'pPipa', renderer: KV, style: pipaStyle, onEachFeature: (f, l) => {
    const p = f.properties, cs = f.geometry.coordinates, mid = cs[Math.floor((cs.length - 1) / 2)], mid2 = cs[Math.ceil((cs.length - 1) / 2)];
    const o = {t: 'pipa', z: [p.zona], id: p.pipe_id, ll: [(mid[1] + mid2[1]) / 2, (mid[0] + mid2[0]) / 2], layer: l, f, dari: p.dari || ujung(cs[0]), ke: p.ke || ujung(cs[cs.length - 1]), luar: p.luar};
    byId.set(p.pipe_id.toLowerCase(), o);
    l.bindTooltip((o.dari && o.ke ? o.dari + ' – ' + o.ke + ' · ' : '') + jenisPipa(p) + ' · ' + fmt(p.length_m, 1) + ' m', {sticky: true});
    l.bindPopup(() => popTitik(o), POP);
    l.on('mouseover', () => { if (l !== pipaSel) l.setStyle({weight: 6}); });
    l.on('mouseout', () => { if (l !== pipaSel) l.setStyle(pipaStyle(f)); });
    l.on('click', e => { if (mOn) return; selPipa(l); o.klik = e.latlng; });
  }}).eachLayer(l => zTambah('pipa', l, [l.feature.properties.zona]));
}
function selPipa(l) {
  if (pipaSel && pipaSel !== l) pipaSel.setStyle(pipaStyle(pipaSel.feature));
  pipaSel = l; if (l) { l.setStyle({weight: 7, color: '#ff7a69'}); l.bringToFront(); titikAtas(); }
}
map.on('popupclose', e => { if (pipaSel && e.popup && e.popup._source === pipaSel) selPipa(null); });
const shR = () => nearZoomR() + (map.getZoom() >= 16.5 ? 6 : 3.5);
function buildMh() {
  G.mh.clearLayers(); G.shaft.clearLayers();
  MH.features.forEach(f => {
    const id = f.properties.manhole_id, ll = [f.geometry.coordinates[1], f.geometry.coordinates[0]];
    const o = {t: 'mh', id, ll, z: f.properties.zona, luar: f.properties.luar}; byId.set(id.toLowerCase(), o);
    o.layer = L.circleMarker(ll, {pane: 'pPipa', renderer: KV, radius: nearZoomR(), color: '#fff', weight: 1.5, fillColor: '#0f1a33', fillOpacity: 1}).bindTooltip(id, {direction: 'top'}).bindPopup(() => popTitik(o), POP);
    zTambah('mh', o.layer, o.z);
    const q = f.properties.shaft; if (q) zTambah('shaft', new Lambang(ll, {pane: 'pPipa', renderer: KV, j: q.j, radius: shR(), color: '#111827', weight: 1.5, dashArray: q.est ? '3 2' : null, fillColor: SHJ[q.j][1], fillOpacity: 1}).bindTooltip(id + ' · ' + shTeks(q), {direction: 'top'}).bindPopup(() => popTitik(o), POP), o.z);
  });
}
function buildSr() {
  G.sr.clearLayers();
  SR.features.forEach(f => {
    const id = f.properties.sr_id, ll = [f.geometry.coordinates[1], f.geometry.coordinates[0]];
    const o = {t: 'sr', id, ll, z: [f.properties.zn], zona: f.properties.zona}; byId.set(id.toLowerCase(), o);
    o.layer = L.circleMarker(ll, {pane: 'pPipa', renderer: KV, radius: nearZoomR(), color: '#fff', weight: 1.2, fillColor: SR_WARNA, fillOpacity: 1}).bindTooltip(id, {direction: 'top'}).bindPopup(() => popTitik(o), POP);
    zTambah('sr', o.layer, o.z);
  });
}
map.on('zoomend', () => { const r = nearZoomR(); G.mh.eachLayer(l => l.setRadius && l.setRadius(r)); G.sr.eachLayer(l => l.setRadius && l.setRadius(r)); G.shaft.eachLayer(l => l.setRadius(shR())); });

function showLayerOf(o) {
  const k = {sr: 'sr', mh: 'mh', pipa: 'pipa'}[o && o.t]; if (!k) return;
  if (!zCocok(o.z)) { zonaSet(0, false); toast(o.id + ' di luar zona yang dipilih, jadi semua zona ditampilkan'); }
  const i = document.querySelector('#lyList input[data-k="' + k + '"]'); if (i && !i.checked) { i.checked = true; i.onchange(); }
}
function buildLayers() {
  $('lyList').innerHTML = LY.map(([k, n, d]) => '<label class="ly"><input type="checkbox" data-k="' + k + '"' + ((lyOn[k] ?? d) ? ' checked' : '') + '> ' + esc(n) + '</label>').join('');
  $('lyList').querySelectorAll('input').forEach(i => { const sync = () => { const k = i.dataset.k; if (i.checked) G[k].addTo(map); else map.removeLayer(G[k]); lyOn[k] = i.checked; LS('ly', JSON.stringify(lyOn)); if (k === 'ok') progPeta(); else titikAtas(); }; i.onchange = sync; sync(); });
}
function legend() {
  const seen = new Map(); zPipa().forEach(f => { const q = f.properties; seen.set(q.layer, (seen.get(q.layer) || 0) + (q.length_m || 0)); });
  let h = Object.entries(C.LAYER_PIPA).filter(([c]) => seen.has(c)).map(([c, n]) => '<div class="lg"><span class="sw" style="background:' + pipaColor(c) + '"></span>' + esc(n) + '<small class="m">' + fmt(seen.get(c)) + ' m</small></div>').join('');
  h += '<div class="lg"><span class="sw pts" style="border-color:' + BATAS + '"></span>Batas zona pekerjaan</div>';
  h += '<div class="lg"><svg class="pnh" viewBox="0 0 24 12" aria-hidden="true"><path d="M4 1.500L20 6 4 10.500 7.500 6z" fill="none" stroke="' + pipaColor('#ffffff') + '" stroke-width="1.600"/></svg>Arah aliran</div>';
  h += '<div class="lg"><span class="dot" style="background:#0f1a33"></span>Manhole</div>';
  const sq = MH.features.filter(f => mhShaft(f) && zCocok(f.properties.zona)); h += Object.entries(SHJ).map(([k, [n]]) => { const j = sq.filter(f => mhShaft(f).j === k).length; return j ? '<div class="lg"><i class="shi ' + k + '"></i>' + n + '<small class="m">' + j + ' unit</small></div>' : ''; }).join('');
  h += '<div class="lg"><span class="sw tep" style="background:#43b02a;--t:' + prTepi() + '"></span>Pipa selesai (bergaris tepi)</div><div class="lg"><span class="dot" style="background:' + PR_MH + '"></span>Manhole selesai</div>';
  h += '<div class="lg"><span class="dot" style="background:' + SR_WARNA + '"></span>Titik SR Rencana</div>';
  h += '<div class="lg"><span class="fmk" style="width:18px;height:18px"><span></span></span>Foto dokumentasi · warna = jenis pekerjaan (lihat Aktivitas lapangan)</div>';
  $('legend').innerHTML = h;
}
/* Perkerasan eksisting di atas jalur pipa, menurut panjang ruas; ikut filter zona. */
const PERK = {'Paving block': '#c2714f', 'Beton': '#a8b3c2', 'Aspal': '#5b6b84', 'Tanah': '#b08a2e'};
function ringkasPerk(P0) {
  const j = Object.entries(PERK).map(([n, c]) => ({n, c, m: P0.filter(f => f.properties.perk === n).reduce((a, f) => a + (f.properties.length_m || 0), 0)})).filter(x => x.m).sort((a, b) => b.m - a.m), T = j.reduce((a, x) => a + x.m, 0);
  $('kPerk').innerHTML = !T ? '' : '<h3>Perkerasan eksisting</h3><div class="pkb" aria-hidden="true">' + j.map(x => '<i style="flex-grow:' + x.m + ';background:' + x.c + '"></i>').join('') + '</div>' + j.map(x => '<div class="pkr"><i style="background:' + x.c + '"></i><span>' + x.n + '</span><small>' + fmt(x.m) + ' m</small><b>' + persen(x.m, T) + '</b></div>').join('');
}
function ringkas() {
  const P0 = zPipa(); ringkasPerk(P0);
  $('kMh').textContent = fmt(MH.features.filter(f => dihitung(f) && zCocok(f.properties.zona)).length);
  $('kRuas').textContent = fmt(P0.length);
  $('kPipa').innerHTML = fmt(P0.reduce((a, f) => a + (f.properties.length_m || 0), 0) / 1000, 2) + '<small> km</small>';
}
function fillLists() {
  const ids = [...byId.values()].map(o => o.id).sort();
  $('dlCari').innerHTML = $('dlId').innerHTML = ids.map(v => '<option value="' + esc(v) + '">').join('');
}


/* ---------- Progress pekerjaan ----------
   Diisi petugas lewat popup pipa/manhole, dicatat server di sheet "Progress" (catatan terakhir tiap titik + item yang berlaku).
   Kode di sheet: 'P0300' untuk pemasangan, 'P0300/galian' untuk item lain.
   PROG: kode huruf kecil -> {m: meter selesai (manhole: 1/0), tg, n}. */
const terbuka = f => f.properties.metode !== 'Pipe jacking', semuaT = () => true, tidakAda = () => false;
/* Shaft pipe jacking berada di manhole: j = D driving, A arrival, DA keduanya; k = kode di gambar; est = belum ada di gambar, diperkirakan dari urutannya. */
const SHJ = {D: ['Driving shaft', '#ff3b30'], A: ['Arrival shaft', '#ffcc00'], DA: ['Driving/arrival shaft', '#ff8a00']};
const mhShaft = f => f.properties.shaft || null, shTeks = q => SHJ[q.j][0] + (q.k ? ' (' + q.k + ')' : q.est ? ' (perkiraan)' : '');
const mhGali = f => !mhShaft(f) && f.properties.manhole_id !== 'WW11'; // galian di titik shaft dihitung sebagai pekerjaan shaft
/* [kunci, nama di panel, nama untuk pipa, nama untuk manhole, berlaku untuk pipa?, berlaku untuk manhole?] */
const ITEM = [
  ['pasang', 'Pemasangan pipa & manhole', 'Pemasangan pipa', 'Pemasangan manhole', semuaT, semuaT],
  ['galian', 'Galian tanah', 'Galian tanah', 'Galian tanah', terbuka, mhGali],
  ['shaft', 'Shaft jacking', '', 'Shaft', tidakAda, f => !!mhShaft(f)],
  ['invert', 'Beton invert manhole', '', 'Beton invert', tidakAda, semuaT],
  ['tutup', 'Tutup manhole', '', 'Pemasangan tutup manhole', tidakAda, semuaT],
  ['urugan', 'Urugan & pemadatan', 'Urugan & pemadatan', 'Urugan & pemadatan', terbuka, mhGali],
  ['jalan', 'Perbaikan jalan', 'Perbaikan jalan', 'Perbaikan jalan', terbuka, semuaT]
];
const itDef = k => ITEM.find(x => x[0] === k), prKode = (id, it) => id.toLowerCase() + (it === 'pasang' ? '' : '/' + it);
const itUntuk = o => ITEM.filter(x => o.t === 'pipa' ? x[4](o.f) : o.t === 'mh' && x[5](stMhF(o.id)));
const itNama = (o, x) => o.t === 'pipa' ? x[2] : x[0] === 'shaft' ? SHJ[mhShaft(stMhF(o.id)).j][0] : x[3];
/* Bar untuk manhole; khusus item shaft dirinci per jenis shaft. */
const mhBar = (m, kls) => { if (!m.length) return ''; const j = L0 => L0.reduce((a, f) => a + prMh(f), 0); if (prI !== 'shaft') return prBar('Manhole', j(m), m.length, 'manhole', kls); return prBar('Shaft', j(m), m.length, 'shaft', kls); };
const shBar = m => Object.entries(SHJ).map(([k, [n, c]]) => { const L0 = m.filter(f => mhShaft(f) && mhShaft(f).j === k); return L0.length ? prBar('<i class="shi ' + k + '"></i>' + n, L0.reduce((a, f) => a + prMh(f), 0), L0.length, 'shaft', 'jn', c) : ''; }).join('');
let PRS = null; // presentasi (js/presentasi.js)
let prI = 'pasang';
const PROG = new Map(); let prG = 'zona', prSiap = false, prLama = false;
const prLen = f => f.properties.length_m || 0;
const prPipa = (f, it) => { const q = PROG.get(prKode(f.properties.pipe_id, it || prI)); return q ? Math.max(0, Math.min(prLen(f), q.m)) : 0; };
const prMh = (f, it) => { const q = PROG.get(prKode(f.properties.manhole_id, it || prI)); return q && q.m > 0 ? 1 : 0; };
const persen = (a, b) => { const p = b ? a / b * 100 : 0; return p > 0 && p < .1 ? '<0,1%' : p > 99.9 && a < b ? '99,9%' : fmt(p, p && p < 100 ? 1 : 0) + '%'; };
const prBar = (nama, a, b, sat, kls, warna) => '<div class="pr ' + (kls || '') + '"><span>' + nama + '</span><b>' + (prSiap ? persen(a, b) : '–') + '</b><span class="bar" role="progressbar" aria-label="' + nama.replace(/<[^>]*>/g, '') + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(b ? a / b * 100 : 0) + '"><i style="width:' + (b ? a / b * 100 : 0) + '%' + (warna ? ';background:' + warna : '') + '"></i></span><small>' + (prSiap ? fmt(a) : '–') + ' dari ' + fmt(b) + ' ' + sat + '</small></div>';
function progRender() {
  if (!PIPA) return;
  const D = itDef(prI), J = (L0, f) => L0.reduce((a, x) => a + f(x, prI), 0), pp = L0 => L0.filter(f => dihitung(f) && D[4](f)), mm = L0 => L0.filter(f => dihitung(f) && D[5](f));
  const bar = (p, m, kp, km) => (p.length ? prBar('Pipa', J(p, prPipa), J(p, prLen), 'm', kp) : '') + mhBar(m, km), P0 = pp(zPipa());
  $('prIt').value = prI; $('prRing').textContent = zona ? '· Zona ' + zona : '';
  $('prTot').innerHTML = bar(P0, mm(MH.features.filter(f => zCocok(f.properties.zona))), 'bs', 'bs mh') || '<p class="sm">Tidak ada item ini di Zona ' + zona + '.</p>';
  document.querySelectorAll('[data-prg]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.prg === prG)));
  if (prG === 'zona') {
    $('prList').innerHTML = [...new Set(PIPA.features.map(f => f.properties.zona).filter(Boolean))].sort().map(z => {
      const isi = bar(pp(PIPA.features.filter(f => f.properties.zona === z)), mm(MH.features.filter(f => (f.properties.zona || []).includes(z))), '', 'mh');
      return isi ? '<button type="button" class="prz" data-z="' + z + '" aria-pressed="' + (z === zona) + '" title="Tampilkan Zona ' + z + ' di peta"><strong>Zona ' + z + '</strong>' + isi + '</button>' : '';
    }).join('');
  } else {
    $('prList').innerHTML = Object.entries(C.LAYER_PIPA).map(([c, n]) => { const p = P0.filter(f => f.properties.layer === c); return p.length ? prBar('<i class="sw" style="background:' + pipaColor(c) + '"></i>' + esc(n), J(p, prPipa), J(p, prLen), 'm', 'jn', pipaColor(c)) : ''; }).join('') || (prI === 'shaft' ? shBar(MH.features.filter(f => dihitung(f) && zCocok(f.properties.zona))) : '<p class="sm" style="margin-top:12px">Item ini hanya untuk manhole.</p>');
  }
  let ak = ''; PROG.forEach(q => { if (q.tg > ak) ak = q.tg; });
  $('prInfo').textContent = (ak ? 'Data sampai ' + dTxt(ak) + '.' : prSiap ? 'Belum ada progress yang diisi.' : prLama ? 'Data progress belum bisa dimuat.' : 'Memuat data progress…') + (prG === 'zona' ? ' Manhole di batas zona dihitung di kedua zona.' : '') + (TAMU || !C.FOTO_URL ? '' : ' Untuk mengisi, klik garis pipa atau manhole di peta.');
  stRender();
}
$('prIt').innerHTML = ITEM.map(x => '<option value="' + x[0] + '">' + esc(x[1]) + '</option>').join('');
$('prIt').onchange = () => { prI = $('prIt').value; progPeta(); progRender(); };
/* Tanda di peta mengikuti item yang dipilih di panel: pipa selesai bergaris tepi, sebagian = tepi putus-putus; manhole selesai berwarna hijau. */
const PR_MH = '#22c55e', prTepi = () => pipaColor('#ffffff') === '#ffffff' ? '#ffffff' : '#111827';
function progPeta() {
  for (let i = ZL.length - 1; i >= 0; i--) if (ZL[i].k === 'ok') ZL.splice(i, 1);
  G.ok.clearLayers();
  PIPA.features.forEach(f => { const m = prPipa(f); if (!m) return; const l = L.polyline(f.geometry.coordinates.map(c => [c[1], c[0]]), {pane: 'pPipa', renderer: KV, interactive: false, color: prTepi(), weight: 9, opacity: .95, lineCap: 'butt', dashArray: m < prLen(f) - .05 ? '7 7' : null}); ZL.push({k: 'ok', l, z: [f.properties.zona]}); if (zCocok([f.properties.zona])) G.ok.addLayer(l); });
  const nyala = map.hasLayer(G.ok); MH.features.forEach(f => { const o = byId.get(f.properties.manhole_id.toLowerCase()); if (o) o.layer.setStyle({fillColor: nyala && prMh(f) ? PR_MH : '#0f1a33'}); });
  titikAtas();
}
function progTerima(L0) {
  PROG.clear(); (Array.isArray(L0) ? L0 : []).forEach(q => { if (q && q[0] && isFinite(q[1])) PROG.set(String(q[0]).toLowerCase(), {m: +q[1], tg: String(q[2] || ''), n: String(q[3] || '')}); });
  prSiap = true; progPeta(); progRender(); if (prO && !$('prm').hidden && !prKirim) { prPilihan(); prKini(); }
  if (PRS) PRS.segar();
}
function loadProg() {
  fetch(C.FOTO_URL + '?mode=progress', {cache: 'no-store'}).then(r => r.json()).then(j => {
    if (!j || !Array.isArray(j.progress)) { prLama = true; progRender(); return; } // server lama belum mengenal progress
    prLama = false; prVersi = j.versi || 1; progTerima(j.progress);
  }).catch(() => { prLama = !prSiap; progRender(); });
}
$('prG').onclick = e => { const b = e.target.closest('[data-prg]'); if (b) { prG = b.dataset.prg; progRender(); } };
$('prList').onclick = e => { const b = e.target.closest('[data-z]'); if (b) { if (mob()) panelSet(false); zonaSet(+b.dataset.z === zona ? 0 : b.dataset.z); } };
function progNilai(o, it) {
  const q = PROG.get(prKode(o.id, it)), pj = o.t === 'pipa' ? prLen(o.f) : 1, m = o.t === 'pipa' ? prPipa(o.f, it) : q && q.m > 0 ? 1 : 0;
  return {q, pj, m, penuh: m >= pj - .05, t: !m ? 'Belum' : o.t === 'mh' || m >= pj - .05 ? 'Selesai' : fmt(m, 1) + ' m (' + persen(m, pj) + ')'};
}
function progBaris(o) {
  if (o.t === 'sr') return ''; if (o.luar) return '<tr><td>Catatan</td><td>Tidak ada di rekap ruas, jadi tidak dihitung</td></tr>';
  return '<tr><td>Progress<br><small class="m">kumulatif</small>' + (itUntuk(o).some(x => progNilai(o, x[0]).q) ? '<br><button type="button" class="lkr" data-rw="' + esc(o.id) + '">Riwayat</button>' : '') + '</td><td>' + itUntuk(o).map(x => { const v = progNilai(o, x[0]); return '<div class="pit"><span>' + esc(itNama(o, x)) + '</span><b class="' + (v.m ? 'prok' : 'prno') + '">' + v.t + '</b></div>'; }).join('') + '</td></tr>';
}
/* Formulir progress */
let prO = null, prF = 'pasang', prS = '0', prKirim = false;
const angka = t => { t = String(t).trim().replace(/\s|m$/gi, ''); if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); return /^\d+(\.\d+)?$/.test(t) ? +t : NaN; };
function prStatus(s) { prS = s; document.querySelectorAll('[data-prs]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.prs === s))); $('prML').hidden = s !== 's'; $('prMsg').textContent = ''; prHitung(); }
function progBuka(id) {
  if (TAMU) { toast('Mode lihat saja: masuk dengan kode akses untuk mengisi progress'); return; }
  const o = byId.get(String(id).toLowerCase()); if (!o || o.t === 'sr' || o.luar || !C.FOTO_URL) { toast('Pengisian progress belum aktif'); return; }
  loadProg(); // kumulatif terbaru, termasuk yang baru diisi orang lain
  prO = o; map.closePopup(); const pipa = o.t === 'pipa', t = ymd(new Date()), L0 = itUntuk(o);
  $('prH').textContent = 'Progress ' + (pipa ? (o.dari && o.ke ? o.dari + ' – ' + o.ke : 'ruas ' + o.id) : 'manhole ' + o.id);
  $('prKet').textContent = pipa ? 'Ruas ' + o.id + ' · ' + jenisPipa(o.f.properties) + ' · panjang ' + fmt(prLen(o.f), 1) + ' m' + (o.f.properties.perk ? ' · perkerasan ' + o.f.properties.perk.toLowerCase() : '') : 'Manhole ' + o.id + (o.z && o.z[0] ? ' · Zona ' + o.z.join(' dan ') : '') + (perkMh(o.id).length ? ' · perkerasan ' + perkMh(o.id).join(' dan ').toLowerCase() : '');
  prPilihan();
  $('prSeb').hidden = !pipa; ['prDari', 'prSampai'].forEach(i => { $(i).max = t; $(i).min = '2026-10-19'; $(i).value = t; }); $('prNama').value = LS('nama');
  prItem(L0.some(x => x[0] === prI) ? prI : 'pasang'); $('prm').hidden = false; $('prm').querySelector('.cbd').scrollTop = 0; prGpsMulai();
}
/* Nama perangkat pengirim. Peramban tidak memberi nama yang dipasang pemiliknya; yang tersedia: model (Android), iPhone/iPad, atau sistem komputernya. */
let ALAT = '', ALAT_WM = ''; // yang di watermark tanpa nama peramban
(async () => {
  const u = navigator.userAgent, d = navigator.userAgentData; let hv = {}; try { if (d) hv = await d.getHighEntropyValues(['model', 'platformVersion']); } catch (e) {}
  const v = parseInt(hv.platformVersion) || 0, q = x => (u.match(x) || [])[1] || '';
  let nm, os = '';
  if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) { nm = /iPhone/.test(u) ? 'iPhone' : 'iPad'; os = q(/OS (\d+(?:_\d+)?) like/).replace('_', '.'); os = os && 'iOS ' + os; }
  else if (/Android/.test(u)) { const m = hv.model || q(/Android [\d.]+; ([^;)]+?)(?: Build[^;)]*)?[;)]/); nm = m && m !== 'K' ? m : 'HP Android'; os = 'Android ' + (v || q(/Android (\d+)/)); }
  else if (/Windows/.test(u)) nm = 'Komputer Windows' + (v ? v >= 13 ? ' 11' : ' 10' : '');
  else nm = /Macintosh/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : /Linux/.test(u) ? 'Komputer Linux' : 'Perangkat lain';
  const br = /Edg\w*\//.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /OPR\//.test(u) ? 'Opera' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : '';
  ALAT_WM = [nm, os].filter(Boolean).join(' · ').slice(0, 60);
  ALAT = [nm, os, br].filter(Boolean).join(' · ').slice(0, 80); $('prDv').textContent = $('fDv').textContent = 'Perangkat yang dicatat: ' + ALAT;
})();
/* GPS pengisi dicatat bersama progress. Dipantau selama formulir terbuka dan diambil fix terbaik; bila tidak didapat, progress tetap bisa disimpan. */
let prGps = null, prGagal = false, prW = null, prVersi = 1;
function prGpsStop() { if (prW !== null) navigator.geolocation.clearWatch(prW); prW = null; }
function prGpsTeks() { $('prLs').textContent = prGps ? 'GPS didapat: ' + prGps.lat.toFixed(6) + ', ' + prGps.lng.toFixed(6) + ' · akurasi ±' + prGps.acc + ' m' : prGagal ? 'GPS belum didapat. Izinkan lokasi untuk situs ini. Progress tetap bisa disimpan tanpa GPS.' : 'Mencari lokasi GPS…'; }
function prGpsMulai() {
  prGpsStop(); prGps = null; prGagal = !navigator.geolocation; prGpsTeks(); if (prGagal) return;
  prW = navigator.geolocation.watchPosition(p => { const g = {lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy)}; if (!prGps || g.acc <= prGps.acc) prGps = g; prGpsTeks(); }, () => { prGagal = true; prGpsTeks(); }, {enableHighAccuracy: true, timeout: 20000, maximumAge: 10000});
}
const prPilihan = () => { $('prFi').innerHTML = itUntuk(prO).map(x => { const v = progNilai(prO, x[0]); return '<option value="' + x[0] + '">' + esc(itNama(prO, x)) + (v.m ? ' — ' + v.t.toLowerCase() : '') + '</option>'; }).join(''); $('prFi').value = prF; };
/* Kumulatif saat ini, lalu kumulatif sesudah isian ini disimpan. */
function prKini() {
  const v = progNilai(prO, prF), pipa = prO.t === 'pipa', p = v.pj ? v.m / v.pj * 100 : 0;
  $('prKini').innerHTML = '<div><span>Kumulatif saat ini</span><b>' + (!prSiap ? 'Memuat…' : pipa ? fmt(v.m, 1) + ' m dari ' + fmt(v.pj, 1) + ' m (' + persen(v.m, v.pj) + ')' : v.m ? 'Selesai' : 'Belum') + '</b></div><span class="bar" aria-hidden="true"><i style="width:' + p + '%"></i></span>'; prHitung();
}
function prHitung() {
  if (!prO) return; const v = progNilai(prO, prF), pipa = prO.t === 'pipa'; let t = '';
  if (prS === 's') { const x = angka($('prM').value), j = v.m + x; t = !(x > 0) ? 'Sisa yang belum dikerjakan: ' + fmt(v.pj - v.m, 1) + ' m.' : j > v.pj + .05 ? 'Melebihi sisa ' + fmt(v.pj - v.m, 1) + ' m.' : 'Kumulatif menjadi ' + fmt(Math.min(j, v.pj), 1) + ' m dari ' + fmt(v.pj, 1) + ' m (' + persen(Math.min(j, v.pj), v.pj) + ').'; }
  else if (prS === '1' && pipa && !v.penuh) t = 'Dicatat ' + fmt(v.pj - v.m, 1) + ' m pada periode ini, kumulatif menjadi 100%.';
  else if (prS === '0' && v.m) t = 'Kumulatif dikembalikan ke 0 dan tercatat sebagai koreksi di riwayat.';
  $('prJd').textContent = t; $('prJd').hidden = !t;
}
$('prM').oninput = () => { $('prMsg').textContent = ''; prHitung(); };
$('prDari').onchange = () => { if ($('prSampai').value < $('prDari').value) $('prSampai').value = $('prDari').value; };
$('prSampai').onchange = () => { if ($('prSampai').value && $('prDari').value > $('prSampai').value) $('prDari').value = $('prSampai').value; };
/* Ganti item: isian dikosongkan; bila item itu sudah sebagian dikerjakan, langsung siap menambah. */
function prItem(it) { prF = it; $('prFi').value = it; const v = progNilai(prO, it); $('prM').value = ''; prKini(); prStatus(v.m ? v.penuh ? '1' : 's' : ''); } // belum ada catatan: petugas harus memilih sendiri
$('prFi').onchange = () => prItem($('prFi').value);
$('prSt').onclick = e => { const b = e.target.closest('[data-prs]'); if (b) { prStatus(b.dataset.prs); if (prS === 's') $('prM').focus(); } };
function prTutup() { if (prKirim || !$('rwy').hidden) return; $('prm').hidden = true; prGpsStop(); }
async function progSimpan() {
  if (prKirim || TAMU || !prO) return;
  const e = $('prMsg'), pipa = prO.t === 'pipa', pj = pipa ? prLen(prO.f) : 1, nama = $('prNama').value.trim(), dari = $('prDari').value, tg = $('prSampai').value, v0 = progNilai(prO, prF); e.textContent = '';
  let m = prS === '1' ? pj : 0, tb = 0;
  if (!prS) { e.textContent = 'Pilih status pekerjaan: ' + (pipa ? 'Belum, Sebagian, atau Selesai.' : 'Belum atau Selesai.'); return; }
  if (prS === 's') { tb = angka($('prM').value); if (!(tb > 0)) { e.textContent = 'Isi panjang yang dikerjakan pada periode ini dalam meter, mis. 12,5.'; return; } m = v0.m + tb; if (m > pj + .05) { e.textContent = 'Melebihi panjang ruas. Sisa yang belum dikerjakan ' + fmt(pj - v0.m, 1) + ' m.'; return; } m = Math.min(Math.round(m * 100) / 100, pj); }
  else if (Math.abs(m - v0.m) < .05) { e.textContent = m ? 'Item ini sudah tercatat selesai.' : 'Item ini memang belum ada progressnya.'; return; }
  const hr = ymd(new Date()), tglOk = t => /^\d{4}-\d{2}-\d{2}$/.test(t) && t <= hr;
  if (!tglOk(dari) || !tglOk(tg)) { e.textContent = 'Isi periode pekerjaan: tanggal dari dan sampai, paling lambat hari ini.'; return; }
  if (dari > tg) { e.textContent = 'Tanggal "Dari" tidak boleh melewati tanggal "Sampai".'; return; }
  if (!nama) { e.textContent = 'Isi nama kontributor.'; $('prNama').focus(); return; }
  prKirim = true; $('prOk').disabled = $('prBatal').disabled = $('prX').disabled = $('prRw').disabled = true; $('prOk').textContent = 'Menyimpan…';
  try {
    if (!prGps && !prGagal) { $('prOk').textContent = 'Menunggu GPS…'; for (let i = 0; i < 24 && !prGps && !prGagal; i++) await new Promise(r => setTimeout(r, 250)); $('prOk').textContent = 'Menyimpan…'; }
    const g = prGps, nmI = itNama(prO, itDef(prF));
    const j = await fPost({kode_akses: KODE, aksi: 'progress', jenis: pipa ? 'Pipa' : 'Manhole', kode: prO.id + (prF === 'pasang' ? '' : '/' + prF), zona: (prO.z || []).join(' & '), lat: g ? g.lat : '', lng: g ? g.lng : '', akurasi: g ? g.acc : '', perangkat: ALAT,
      // server versi lama belum punya kolom periode/GPS, jadi dititipkan di kolom uraian; server baru membacanya kembali di riwayat
      dari, sampai: tg, ...(tb ? {tambah: tb} : {}),
      uraian: nmI + (prVersi === 2 ? ' · ' + dari + ' s.d. ' + tg : prVersi < 2 && g ? ' · GPS ' + g.lat.toFixed(5) + ',' + g.lng.toFixed(5) + ' ±' + g.acc + ' m' : pipa ? ' · ' + jenisPipa(prO.f.properties) : ''), panjang: pipa ? pj : 1, terpasang: m, tanggal: tg, nama});
    if (!j.ok) { if (j.pesan === SALAH) throw new Error('Server menolak kode akses. Muat ulang halaman, lalu masuk lagi dengan kode terbaru.'); throw new Error(!j.progress && /koordinat/i.test(j.pesan || '') ? 'Server belum mendukung progress. Pasang Code.gs yang baru dulu.' : j.pesan || 'Server menolak data.'); }
    if (isFinite(j.terpasang) && j.terpasang !== null) m = +j.terpasang; LS('nama', nama); PROG.set(prKode(prO.id, prF), {m, tg, n: nama}); prSiap = true; progPeta(); progRender();
    prKirim = false; prTutup(); toast(itNama(prO, itDef(prF)) + ' ' + prO.id + ' tersimpan');
  } catch (x) { e.textContent = x instanceof TypeError ? 'Koneksi terputus atau server tidak terjangkau. Progress belum disimpan.' : x.message; }
  finally { prKirim = false; $('prOk').disabled = $('prBatal').disabled = $('prX').disabled = $('prRw').disabled = false; $('prOk').textContent = 'Simpan'; }
}
/* ----- Riwayat pengisian progress ----- */
const periodeTxt = (a, b) => { if (!a || a === b) return dTxt(b || a); const p = a.split('-'), q = b.split('-'); return (p[0] === q[0] ? p[1] === q[1] ? +p[2] : dTxt(a).slice(0, -5) : dTxt(a)) + ' – ' + dTxt(b); };
const RW = {o: null, L: [], n: 0};
/* Baris server: [kode, kumulatif, dari, sampai, nama, waktu isi], urut dari yang pertama. */
const ambilRiwayat = id => fetch(C.FOTO_URL + '?mode=riwayat&kode=' + encodeURIComponent(id), {cache: 'no-store'}).then(r => r.json()).then(j => Array.isArray(j && j.riwayat) ? {L: j.riwayat} : {lama: true, L: itUntuk(byId.get(id.toLowerCase())).flatMap(x => { const q = PROG.get(prKode(id, x[0])); return q ? [[prKode(id, x[0]), q.m, q.tg, q.tg, q.n, '']] : []; })});
function rwBuka(id, it) {
  const o = byId.get(String(id).toLowerCase()); if (!o) return; const n = ++RW.n; RW.o = o; RW.L = [];
  $('rwH').textContent = 'Riwayat ' + (o.t === 'pipa' && o.dari && o.ke ? o.dari + ' – ' + o.ke : o.id); $('rwFL').hidden = true; $('rwB').innerHTML = '<p class="sm">Memuat riwayat…</p>'; $('rwy').hidden = false;
  ambilRiwayat(o.id).then(j => {
    if (n !== RW.n) return; const akhir = {}; RW.lama = !!j.lama;
    RW.L = j.L.map(r => { const k = String(r[0]).toLowerCase(), x = ITEM.find(q => prKode(o.id, q[0]) === k); if (!x) return null; const m = +r[1] || 0, tb = m - (akhir[k] || 0); akhir[k] = m; return {x, m, tb, a: r[2], b: r[3], n: r[4], w: r[5]}; }).filter(Boolean);
    const ada = itUntuk(o).filter(x => RW.L.some(r => r.x === x)); $('rwFL').hidden = ada.length < 2;
    $('rwF').innerHTML = '<option value="">Semua item</option>' + ada.map(x => '<option value="' + x[0] + '">' + esc(itNama(o, x)) + '</option>').join(''); $('rwF').value = it && ada.some(x => x[0] === it) ? it : ''; rwTampil();
  }).catch(() => { if (n === RW.n) { $('rwB').innerHTML = '<p class="sm">Riwayat belum bisa dimuat. Periksa koneksi internet.</p><button type="button" class="btn sm" id="rwU">Coba lagi</button>'; $('rwU').onclick = () => rwBuka(id, it); } });
}
function rwTampil() {
  const o = RW.o, it = $('rwF').value, pipa = o.t === 'pipa', L0 = RW.L.filter(r => !it || r.x[0] === it).reverse();
  $('rwB').innerHTML = (L0.length ? '<ol class="tl">' + L0.map(r => { const pj = pipa ? prLen(o.f) : 1, kor = r.tb < -.005;
    return '<li class="' + (kor ? 'kor' : '') + '"><div class="tlh"><b>' + esc(periodeTxt(r.a, r.b)) + '</b><strong>' + (kor ? 'Koreksi' + (pipa ? ' −' + fmt(-r.tb, 1) + ' m' : '') : pipa ? '+' + fmt(r.tb, 1) + ' m' : 'Selesai') + '</strong></div>'
      + (it ? '' : '<div class="tli">' + esc(itNama(o, r.x)) + '</div>') + (pipa ? '<div class="tlk"><span class="bar" aria-hidden="true"><i style="width:' + Math.min(100, r.m / pj * 100) + '%"></i></span><span>Kumulatif ' + fmt(r.m, 1) + ' m (' + persen(r.m, pj) + ')</span></div>' : '')
      + '<small>' + esc(r.n || 'Tanpa nama') + (r.w ? ' · diisi ' + esc(dTxt(ymd(r.w)) + ', ' + jam(r.w)) : '') + '</small></li>'; }).join('') + '</ol>' : '<p class="sm">Belum ada progress yang diisi.</p>')
    + (RW.lama && L0.length ? '<p class="sm">Baru catatan terakhir yang tampil. Riwayat lengkap muncul setelah server foto (Code.gs) diperbarui.</p>' : '');
}
$('rwF').onchange = rwTampil; $('rwX').onclick = () => { $('rwy').hidden = true; }; $('rwy').onclick = e => { if (e.target === $('rwy')) $('rwy').hidden = true; };
$('prRw').onclick = () => rwBuka(prO.id, prF);
// lebih dulu dari penangan Escape lain, supaya yang tertutup hanya riwayatnya
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('rwy').hidden) { kibor = true; e.stopPropagation(); $('rwy').hidden = true; } }, true);
$('prOk').onclick = progSimpan; $('prBatal').onclick = $('prX').onclick = prTutup;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('prm').hidden) prTutup(); });

/* ---------- Popup titik ---------- */
/* Perkerasan eksisting dicatat per ruas di rekap; manhole mengikuti ruas yang terhubung kepadanya. */
const perkMh = id => [...new Set(PIPA.features.filter(f => f.properties.perk && (f.properties.dari === id || f.properties.ke === id)).map(f => f.properties.perk))];
function popTitik(o) {
  let h = '<h4>' + esc(o.id) + '</h4><table class="pp">';
  if (o.z && o.z[0]) h += '<tr><td>Zona</td><td>' + o.z.join(' dan ') + '</td></tr>';
  if (o.t === 'mh') {
    const mf = stMhF(o.id).properties; h += '<tr><td>Jenis</td><td>Manhole</td></tr>';
    if (mf.shaft) h += '<tr><td>Shaft</td><td><i class="shi ' + mf.shaft.j + '"></i> ' + shTeks(mf.shaft) + (mf.shaft.est ? '<br><small class="m">Belum ada di gambar, diperkirakan dari urutan shaft</small>' : '') + '</td></tr>';
    if (mf.dlm) h += '<tr><td>Kedalaman</td><td>' + fmt(mf.dlm, 2) + ' m <small class="m">muka tanah ke dasar pipa</small></td></tr>';
    const pk = perkMh(o.id); if (pk.length) h += '<tr><td>Perkerasan eksisting</td><td>' + esc(pk.join(' dan ')) + (pk.length > 1 ? ' <small class="m">menurut ruas yang terhubung</small>' : '') + '</td></tr>';
    const terhubung = [...byId.values()].filter(x => x.t === 'pipa' && (x.dari === o.id || x.ke === o.id));
    if (terhubung.length) h += '<tr><td>Pipa terhubung</td><td>' + terhubung.map(x => esc(x.dari === o.id ? (x.ke || x.id) : (x.dari || x.id))).join(', ') + '</td></tr>';
  } else if (o.t === 'pipa') {
    const p = o.f.properties;
    h = '<h4>' + esc(o.dari && o.ke ? o.dari + ' – ' + o.ke : 'Jalur pipa ' + o.id) + '</h4><table class="pp">';
    h += '<tr><td>ID ruas</td><td>' + esc(o.id) + '</td></tr>' + (p.zona ? '<tr><td>Zona</td><td>' + p.zona + '</td></tr>' : '') + '<tr><td>Jenis pipa</td><td><span class="sw" style="background:' + pipaColor(p.layer) + ';display:inline-block;vertical-align:middle;margin-right:6px"></span>' + esc(jenisPipa(p)) + '</td></tr>' + (p.metode ? '<tr><td>Metode</td><td>' + esc(p.metode) + '</td></tr>' : '') + (p.perk ? '<tr><td>Perkerasan eksisting</td><td>' + esc(p.perk) + '</td></tr>' : '');
    h += '<tr><td>Panjang</td><td>' + fmt(p.length_m, 1) + ' m</td></tr><tr><td>Manhole ujung</td><td>' + esc(o.dari || '–') + ' dan ' + esc(o.ke || '–') + '</td></tr>';
  }
  else {
    h += '<tr><td>Jenis</td><td>Titik SR Rencana</td></tr>' + (o.zona ? '<tr><td>Zona gambar</td><td>' + esc(o.zona) + '</td></tr>' : '');
  }
  h += progBaris(o);
  h += '<tr><td>' + (o.t === 'pipa' ? 'Titik tengah' : 'Koordinat') + '</td><td>' + o.ll[0].toFixed(6) + ', ' + o.ll[1].toFixed(6) + '</td></tr></table>';
  const pair = new Set([o.id]); window.__plist = FOTOS.filter(p => { const l = fLink(p); return l && pair.has(l.id); }).sort(fSort); const ph = window.__plist;
  if (ph.length) h += '<div class="sm" style="margin-top:6px">' + ph.length + ' foto dokumentasi</div><div class="ph">' + ph.slice(0, 8).map(p => fImg(p, 200, 'data-lb="__p" data-fid="' + esc(p.id) + '"')).join('') + '</div>';
  h += '<div class="aksi">' + (TAMU || !C.FOTO_URL || o.t === 'sr' || o.luar ? '' : '<button class="btn sm pri" data-prog="' + esc(o.id) + '">Isi progress</button>') + (TAMU ? '' : '<button class="btn sm" data-up="' + esc(o.id) + '"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/></svg>Unggah foto</button>') + '<a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + o.ll[0] + ',' + o.ll[1] + '">Navigasi</a></div>';
  return h;
}
map.on('popupopen', e => { const el = e.popup.getElement(); if (el) { popPasang(el, () => map.closePopup()); const x = el.querySelector('.leaflet-popup-close-button'); if (x) { x.setAttribute('aria-label', 'Tutup'); x.title = 'Tutup'; } popFokus(); } });
map.on('popupclose', () => { const d = popAsal; popAsal = null; if (d && kibor) setTimeout(() => { if (!ovBuka() && !document.body.classList.contains('pop')) fokusKe(d); }); });
function popPasang(el, tutup) {
  el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { tutup(); fMulai('file', b.dataset.up); });
  el.querySelectorAll('[data-rw]').forEach(b => b.onclick = () => rwBuka(b.dataset.rw));
  el.querySelectorAll('[data-prog]').forEach(b => b.onclick = () => { tutup(); progBuka(b.dataset.prog); });
  el.querySelectorAll('[data-fid]').forEach(im => im.onclick = () => {
    const list = im.dataset.lb === '__g' ? (window.__glist || []) : (window.__plist || []);
    lbOpen(list, Math.max(0, list.findIndex(p => p.id === im.dataset.fid)));
  });
  el.querySelectorAll('[data-fid]').forEach(im => { im.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); im.click(); } }; });
}

/* ---------- Strip map ----------
   Ruas dirangkai menjadi jalur menurut arah aliran (tiap manhole hanya punya satu ruas keluar): jalur utama mengikuti cabang hulu terpanjang,
   cabang lain menjadi jalur sendiri yang berakhir di manhole pertemuannya. Digambar lurus berskala, dilipat bila melebihi lebar layar. */
const ST = {m: 'zona', k: null, s: ''}; let stLebar = 0;
const stBuka = () => !$('strip').hidden;
function stSet(buka) {
  if (buka && !PIPA) return; $('strip').hidden = !buka; $('bStrip').setAttribute('aria-pressed', String(buka)); document.body.classList.toggle('strip', buka); ['side', 'bLipat', 'mapbox'].forEach(i => { $(i).inert = buka; });
  if (!buka) { setTimeout(() => map.invalidateSize({pan: false})); return; }
  map.closePopup(); if (zona) { ST.m = 'zona'; ST.k = zona; ST.s = ''; } stRender(); $('strip').scrollTop = 0;
}
function stJalur(L0) {
  const hulu = new Map(), keluar = new Set(L0.map(f => f.properties.dari)); L0.forEach(f => { const k = f.properties.ke; if (!hulu.has(k)) hulu.set(k, []); hulu.get(k).push(f); });
  const dlm = new Map(), dalam = f => { if (!dlm.has(f)) { dlm.set(f, 0); dlm.set(f, prLen(f) + Math.max(0, ...(hulu.get(f.properties.dari) || []).map(dalam))); } return dlm.get(f); };
  const mulai = L0.filter(f => !keluar.has(f.properties.ke)), out = [];
  while (mulai.length) {
    const jl = []; let f = mulai.pop();
    while (f) { jl.push(f); const c = (hulu.get(f.properties.dari) || []).slice().sort((a, b) => dalam(b) - dalam(a)); f = c.shift(); mulai.push(...c); }
    out.push(jl.reverse());
  }
  return out.map(r => ({r, L: r.reduce((a, f) => a + prLen(f), 0)})).sort((a, b) => b.L - a.L);
}
const stKel = () => ST.m === 'zona'
  ? [...new Set(PIPA.features.map(f => f.properties.zona).filter(Boolean))].sort().map(z => [z, 'Zona ' + z, f => f.properties.zona === z])
  : Object.entries(C.LAYER_PIPA).map(([c, n]) => [c, n, f => f.properties.layer === c]);
let MHF = null; const stMhF = id => { if (!MHF) MHF = new Map(MH.features.map(f => [f.properties.manhole_id, f])); return MHF.get(id); };
const stMh = L0 => [...new Set(L0.flatMap(f => [f.properties.dari, f.properties.ke]))].map(stMhF).filter(Boolean);
/* Lambang shaft di atas titik manhole */
const stShaft = (q, X, y) => { const c = y + 8; return '<path class="stem" d="M' + X + ' ' + (c + 5) + 'V' + (y + 19) + '"/><path class="shp" d="' + (q.j === 'D' ? 'M' + X + ' ' + (c - 7) + 'l7 12h-14z' : q.j === 'A' ? 'M' + (X - 5.5) + ' ' + (c - 6) + 'h11v11h-11z' : 'M' + X + ' ' + (c - 8) + 'l7 7-7 7-7-7z') + '" fill="' + SHJ[q.j][1] + '"' + (q.est ? ' stroke-dasharray="3 2"' : '') + '/>'; };
/* Pita abu-abu bergaris warna pipa = belum; terisi penuh warna pipa = selesai. Skala jalur dirapatkan sedikit bila dengan begitu muat satu baris; selebihnya dilipat. */
function stGambar(jl, W) {
  const PX = 20, TB = 64, D = itDef(prI), brs = [[]], lebar = k => jl.r.reduce((a, f) => a + Math.max(40, prLen(f) * k), 0); let x = 0, lw = 0, SK = 1.7;
  for (let k = 1.7; k >= 1.1; k -= .05) if (lebar(k) <= W - PX * 2) { SK = k; break; }
  jl.r.forEach(f => { const w = Math.min(W - PX * 2, Math.max(40, prLen(f) * SK)); if (x && x + w > W - PX * 2) { brs.push([]); x = 0; } brs[brs.length - 1].push({f, x, w}); x += w; lw = Math.max(lw, x); });
  let h = '';
  brs.forEach((b, i) => {
    const y = i * TB; let akhir = -99;
    b.forEach(({f, x, w}) => {
      const p = f.properties, laku = D[4](f), m = laku ? prPipa(f) : 0, c = pipaColor(p.layer), t = fmt(prLen(f), 1), X = PX + x;
      h += '<g class="' + (laku ? 'str1' : 'str0') + '" data-sid="' + esc(p.pipe_id) + '" data-u="' + (i * 1e4 + X + w / 2) + '" role="button" tabindex="-1"><title>' + esc(p.dari + ' – ' + p.ke + ' · ' + jenisPipa(p) + ' · ' + t + ' m' + (laku ? ' · ' + (m ? persen(m, prLen(f)) + ' selesai' : 'belum') : '')) + '</title><rect x="' + X + '" y="' + y + '" width="' + w + '" height="44" fill="transparent"/>'
        + '<rect class="pt" x="' + X + '" y="' + (y + 18) + '" width="' + w + '" height="14"' + (laku ? ' style="stroke:' + c + '"' : '') + '/>' + (m ? '<rect x="' + X + '" y="' + (y + 17) + '" width="' + (w * m / prLen(f)).toFixed(1) + '" height="16" fill="' + c + '"/>' : '')
        + '<text class="stp" x="' + (X + w / 2) + '" y="' + (y + 11) + '">' + t + '</text></g>';
    });
    const u = b[b.length - 1], tt = b.map(q => [q.f.properties.dari, PX + q.x]).concat([[u.f.properties.ke, PX + u.x + u.w]]);
    tt.forEach(([id, X], n) => {
      const g = stMhF(id), ok = g && D[5](g) && prMh(g), ujung = n === tt.length - 1, tulis = ujung || n === 0 || (X - akhir >= 33 && tt[tt.length - 1][1] - X >= 33); if (tulis) akhir = X;
      h += '<g data-sid="' + esc(id) + '" data-u="' + (i * 1e4 + X) + '" role="button" tabindex="' + (i || n ? -1 : 0) + '"><title>' + esc(id) + (g && D[5](g) ? (ok ? ' · selesai' : ' · belum') : '') + (g && mhShaft(g) ? ' · ' + shTeks(mhShaft(g)) : '') + '</title>' + (g && mhShaft(g) ? stShaft(mhShaft(g), X, y) : '') + '<circle cx="' + X + '" cy="' + (y + 25) + '" r="9" fill="transparent"/><circle class="stm' + (ok ? ' ok' : '') + '" cx="' + X + '" cy="' + (y + 25) + '" r="6"/>' + (tulis ? '<text class="stq" x="' + X + '" y="' + (y + 48) + '">' + esc(id.replace(/^MH-/, '')) + '</text>' : '') + '</g>';
    });
  });
  const w = Math.ceil(lw + PX * 2), H = brs.length * TB - 12;
  return '<svg width="' + w + '" height="' + H + '" viewBox="0 0 ' + w + ' ' + H + '" role="group" aria-label="Strip map, panah kiri dan kanan untuk berpindah: ' + esc(jl.r[0].properties.dari + ' ke ' + jl.r[jl.r.length - 1].properties.ke) + '">' + h + '</svg>';
}
/* Nama jalur: nama jalan yang paling panjang dilalui, kalau ada di data. */
function stNama(jl) { const m = new Map(); jl.r.forEach(f => { const j = f.properties.jalan; if (j) m.set(j, (m.get(j) || 0) + prLen(f)); }); const t = [...m].sort((a, b) => b[1] - a[1])[0]; return t ? t[0] : ''; }
/* Persentase kelompok ruas: menurut panjang pipa, atau jumlah manhole bila itemnya khusus manhole. */
function stNilai(L0) {
  const D = itDef(prI), j = (a, f) => a.reduce((s, x) => s + f(x), 0), p = L0.filter(D[4]); let a = j(p, prPipa), b = j(p, prLen);
  if (!p.length) { const m = stMh(L0).filter(D[5]); a = j(m, prMh); b = m.length; }
  return b ? {t: prSiap ? persen(a, b) : '–', w: prSiap ? a / b * 100 : 0} : {t: 'tidak ada', w: 0, x: true};
}
const stMini = v => '<span class="bar"><i style="width:' + v.w + '%"></i></span>';
function stRender() {
  if (!stBuka() || !PIPA) return;
  const K = stKel(), semua = PIPA.features.filter(dihitung), D = itDef(prI), zn = ST.m === 'zona'; if (!K.some(k => k[0] === ST.k)) ST.k = K[0][0];
  const kel = K.find(k => k[0] === ST.k), P1 = semua.filter(kel[2]), jum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  document.querySelectorAll('[data-stm]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.stm === ST.m)));
  $('stK').innerHTML = K.map(([k, n, f]) => { const g = semua.filter(f), v = stNilai(g); return '<button type="button" class="stt" data-stk="' + k + '" aria-pressed="' + (k === ST.k) + '"><span>' + (zn ? '' : '<i class="sw" style="background:' + pipaColor(k) + '"></i>') + esc(n) + '</span><b>' + v.t + '</b>' + stMini(v) + '<small>' + fmt(jum(g, prLen)) + ' m</small></button>'; }).join('');
  const sb = zn ? Object.entries(C.LAYER_PIPA).filter(([c]) => P1.some(f => f.properties.layer === c)) : [...new Set(P1.map(f => f.properties.zona))].sort().map(z => [String(z), 'Zona ' + z]);
  if (!sb.some(x => x[0] === ST.s)) ST.s = '';
  $('stSl').textContent = zn ? 'Jenis pipa' : 'Zona';
  $('stS').innerHTML = '<option value="">' + (zn ? 'Semua jenis pipa' : 'Semua zona') + '</option>' + sb.map(([v, n]) => '<option value="' + v + '">' + esc(n) + '</option>').join(''); $('stS').value = ST.s; $('stIt').value = prI;
  const L0 = P1.filter(f => !ST.s || String(zn ? f.properties.layer : f.properties.zona) === ST.s), M0 = stMh(L0), pj = L0.filter(D[4]), mj = M0.filter(D[5]);
  // per jenis pipa dipecah lagi per zona supaya daftarnya tidak menjadi satu deret panjang
  const bag = (zn ? [['', L0]] : [...new Set(L0.map(f => f.properties.zona))].sort().map(z => ['Zona ' + z, L0.filter(f => f.properties.zona === z)])).map(([n, l]) => ({n, l, J: stJalur(l)}));
  $('stJ').textContent = kel[1] + (ST.s ? ' · ' + sb.find(x => x[0] === ST.s)[1] : ''); $('stI').textContent = fmt(jum(L0, prLen), 1) + ' m · ' + fmt(L0.length) + ' ruas · ' + fmt(M0.length) + ' manhole · ' + (M0.some(mhShaft) ? fmt(M0.filter(mhShaft).length) + ' shaft · ' : '') + fmt(jum(bag, b => b.J.length)) + ' jalur';
  $('stT').innerHTML = (pj.length ? prBar('Pipa', jum(pj, prPipa), jum(pj, prLen), 'm', 'bs') : '') + mhBar(mj, 'bs mh') + (pj.length || mj.length ? '' : '<p class="sm">Item ini tidak ada di kelompok yang dipilih.</p>');
  const w0 = new Map(); L0.forEach(f => w0.set(f.properties.layer, (w0.get(f.properties.layer) || 0) + prLen(f))); const c0 = pipaColor([...w0].sort((a, b) => b[1] - a[1])[0][0]);
  $('stG').innerHTML = (pj.length ? '<span><i class="gb" style="border-color:' + c0 + '"></i>Pipa belum</span><span><i class="gb" style="border-color:' + c0 + ';background:' + c0 + '"></i>Pipa selesai</span>' : '') + (mj.length ? '<span><i class="gm"></i>Manhole belum</span><span><i class="gm ok"></i>Manhole selesai</span>' : '') + Object.entries(SHJ).filter(([k]) => M0.some(f => mhShaft(f) && mhShaft(f).j === k)).map(([k, [n]]) => '<span><i class="shi ' + k + '"></i>' + n + '</span>').join('') + (M0.some(f => mhShaft(f) && mhShaft(f).est) ? '<span><i class="shi A est"></i>Shaft perkiraan</span>' : '') + (zn && sb.length > 1 && !ST.s ? sb.map(([c, n]) => '<span><i class="sw" style="background:' + pipaColor(c) + '"></i>' + esc(n) + '</span>').join('') : '') + '<em>Klik ruas atau manhole untuk rincian' + (TAMU || !C.FOTO_URL ? '' : ' dan isi progress') + '</em>';
  stLebar = $('stL').clientWidth; const W = stLebar - (stLebar > 760 ? 264 : 0) - 2; let no = 0;
  $('stL').innerHTML = bag.map(b => (b.n ? '<h4 class="stz"><span>' + b.n + '</span><small>' + fmt(jum(b.l, prLen), 1) + ' m · ' + fmt(b.J.length) + ' jalur</small><b>' + stNilai(b.l).t + '</b></h4>' : '') + b.J.map(jl => {
    const a = jl.r[0].properties.dari, z = jl.r[jl.r.length - 1].properties.ke, n = stNama(jl), v = stNilai(jl.r), n0 = stMh(jl.r).filter(mhShaft).length;
    return '<article class="stj"><header><i>' + (++no) + '</i><div><b>' + esc(n || 'Jalur ' + a) + '</b><small>' + esc(a + ' → ' + z) + '</small><small>' + fmt(jl.L, 1) + ' m · ' + jl.r.length + ' ruas' + (n0 ? ' · ' + n0 + ' shaft' : '') + '</small>' + (v.x ? '' : '<div class="stv">' + stMini(v) + '<strong>' + v.t + '</strong></div>') + '</div></header>' + stGambar(jl, W) + '</article>'; }).join('')).join('');
}
$('stIt').innerHTML = $('prIt').innerHTML; $('stIt').onchange = () => { prI = $('stIt').value; progPeta(); progRender(); };
$('stS').onchange = () => { ST.s = $('stS').value; stRender(); };
$('stM').onclick = e => { const b = e.target.closest('[data-stm]'); if (b && b.dataset.stm !== ST.m) { ST.m = b.dataset.stm; ST.k = null; ST.s = ''; stRender(); } };
$('stK').onclick = e => { const b = e.target.closest('[data-stk]'); if (b) { ST.k = ST.m === 'zona' ? +b.dataset.stk : b.dataset.stk; stRender(); } };
$('bStrip').onclick = () => stSet(!stBuka()); $('stX').onclick = () => stSet(false);
let stT = 0; addEventListener('resize', () => { clearTimeout(stT); stT = setTimeout(() => { if (stBuka() && $('stL').clientWidth !== stLebar) stRender(); }, 150); });
const sdTutup = () => { $('std').hidden = true; };
$('stL').onclick = e => {
  const g = e.target.closest('[data-sid]'), o = g && byId.get(g.dataset.sid.toLowerCase()); if (!o) return;
  $('sdB').innerHTML = popTitik(o); const j = $('sdB').querySelector('h4'); $('sdH').textContent = j.textContent; j.remove();
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = 'Lihat di peta'; b.onclick = () => { sdTutup(); stSet(false); showLayerOf(o); map.invalidateSize({pan: false}); GR.terbang(o.ll, 19, () => o.layer.openPopup()); };
  $('sdB').lastElementChild.append(b); popPasang($('sdB'), sdTutup); $('std').hidden = false; $('sdB').scrollTop = 0;
};
/* Keyboard: tiap jalur satu perhentian Tab; panah berpindah antar ruas dan manhole, Enter membuka rinciannya. */
$('stL').addEventListener('keydown', e => {
  const g = e.target.closest('[data-sid]'); if (!g) return; const L0 = [...g.closest('svg').querySelectorAll('[data-u]')].sort((a, b) => a.dataset.u - b.dataset.u), i = L0.indexOf(g), k = {ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: L0.length - 1}[e.key];
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', {bubbles: true})); } else if (k !== undefined) { e.preventDefault(); const t = L0[Math.max(0, Math.min(L0.length - 1, k))]; g.tabIndex = -1; t.tabIndex = 0; t.focus(); }
});
$('sdX').onclick = sdTutup; $('std').onclick = e => { if (e.target === $('std')) sdTutup(); };
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !stBuka()) return; if (!$('std').hidden) { if ($('lb').hidden) sdTutup(); } else if (![...document.querySelectorAll('.ov')].some(x => !x.hidden)) stSet(false); }, true);

/* ---------- Cari ---------- */
/* ID yang ditulis lengkap atau nomornya tepat langsung dibuka; bila cocok dengan beberapa titik, pilihannya ditampilkan. */
const nomor = t => (/(\d+)$/.exec(t) || [])[1], cariTutup = () => { $('cariL').hidden = true; $('cariL').innerHTML = ''; };
function cariKe(o) {
  cariTutup(); if (mob()) { $('cari').blur(); panelSet(false); } // di HP panel menutupi peta
  showLayerOf(o); GR.terbang(o.ll, 19, () => { if (o.layer) { o.layer.openPopup(); popFokus(); } });
}
$('cari').addEventListener('keydown', e => {
  if (e.key === 'Escape') { cariTutup(); return; }
  if (e.key !== 'Enter') return;
  const q = $('cari').value.trim().toLowerCase(); if (!q) return;
  const pas = byId.get(q); if (pas) { cariKe(pas); return; }
  const semua = [...byId.values()], sama = /^\d+$/.test(q) ? semua.filter(x => x.t !== 'sr' && +nomor(x.id) === +q) : [], L0 = sama.concat(semua.filter(x => !sama.includes(x) && x.id.toLowerCase().includes(q)));
  if (!L0.length) { cariTutup(); toast('Titik "' + $('cari').value + '" tidak ditemukan'); return; }
  if (L0.length === 1 || (sama.length === 1 && nomor(sama[0].id) === q)) { cariKe(L0[0]); return; }
  $('cariL').innerHTML = '<p class="sm" role="status">' + fmt(L0.length) + ' titik cocok, pilih salah satu' + (L0.length > 8 ? ' (8 pertama)' : '') + '</p>' + L0.slice(0, 8).map(o => '<button type="button" data-cr="' + esc(o.id) + '"><b>' + esc(o.id) + '</b><small>' + esc(o.t === 'pipa' ? (o.dari && o.ke ? o.dari + ' – ' + o.ke : 'Ruas pipa') : o.t === 'mh' ? 'Manhole' : 'Titik SR Rencana') + '</small></button>').join('');
  $('cariL').hidden = false;
});
$('cari').addEventListener('input', cariTutup);
$('cariL').addEventListener('click', e => { const b = e.target.closest('[data-cr]'); if (b) cariKe(byId.get(b.dataset.cr.toLowerCase())); });

/* ---------- Kontrol peta: GPS & ukur ---------- */
const Ctl = L.Control.extend({onAdd() {
  const d = L.DomUtil.create('div', 'lc leaflet-bar');
  d.innerHTML = '<a id="cGps" href="#" role="button" title="Lokasi saya (GPS)" aria-label="Lokasi saya (GPS)" aria-pressed="false"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 2v3M12 19v3M2 12h3M19 12h3M12 12h.01"/></svg></a><a id="cMsr" href="#" role="button" title="Ukur jarak" aria-label="Ukur jarak" aria-pressed="false"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16.5L16.5 3 21 7.5 7.5 21zM7 12.5l2 2M10.5 9l2 2M14 5.5l2 2"/></svg></a><a id="cHome" href="#" role="button" title="Tampilkan seluruh jaringan" aria-label="Tampilkan seluruh jaringan"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg></a>';
  d.addEventListener('click', e => e.preventDefault()); d.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); e.target.click(); } });
  L.DomEvent.disableClickPropagation(d); return d;
}});
map.addControl(new Ctl({position: 'topright'}));
const gpsTanda = on => { $('cGps').classList.toggle('on', on); $('cGps').setAttribute('aria-pressed', String(on)); };
let me = null, meAcc = null, meD = null /* denyut */, gpsOn = false, first = false;
$('cGps').onclick = () => {
  if (gpsOn) { map.stopLocate(); [me, meAcc, meD].forEach(x => x && map.removeLayer(x)); me = meAcc = meD = null; gpsOn = false; gpsTanda(false); return; }
  if (!navigator.geolocation) { toast('Perangkat ini tidak mendukung GPS'); return; }
  gpsOn = first = true; gpsTanda(true); toast('Mencari lokasi…');
  map.locate({watch: true, enableHighAccuracy: true, setView: false, maximumAge: 5000});
};
map.on('locationfound', e => {
  if (!me) { meAcc = L.circle(e.latlng, {radius: e.accuracy, color: '#3c83d6', weight: 1, fillOpacity: .12, interactive: false}).addTo(map); me = L.circleMarker(e.latlng, {radius: 8, color: '#fff', weight: 3, fillColor: '#3c83d6', fillOpacity: 1, interactive: false}).addTo(map); }
  if (!meD) meD = L.marker(e.latlng, {pane: 'pSorot', interactive: false, keyboard: false, icon: L.divIcon({className: 'gr-cincin biru', html: '<i></i>', iconSize: [0, 0]})}).addTo(map);
  else { meD.setLatLng(e.latlng); me.setLatLng(e.latlng); meAcc.setLatLng(e.latlng).setRadius(e.accuracy); }
  if (first) { first = false; map.flyTo(e.latlng, Math.max(map.getZoom(), 18)); toast('Akurasi sekitar ' + Math.round(e.accuracy) + ' m'); }
});
map.on('locationerror', e => { gpsOn = false; gpsTanda(false); map.stopLocate(); toast(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini.' : 'Lokasi belum didapat. Pastikan GPS aktif dan coba di tempat terbuka.'); });
/* Tampilan awal memuat seluruh jaringan pipa di ukuran layar apa pun, dengan ruang untuk tombol di tepi peta. */
function pasLayar(gerak) {
  const b = L.latLngBounds([]); PIPA && PIPA.features.forEach(f => f.geometry.coordinates.forEach(c => b.extend([c[1], c[0]]))); if (!b.isValid()) { map.setView(C.PUSAT, C.ZOOM); return; }
  const m = map.getSize(), tegak = m.x < 600; GR.muat(b, {paddingTopLeft: tegak ? [16, 112] : [28, m.y < 420 ? 56 : 68], paddingBottomRight: tegak ? [16, 120] : [m.y < 420 ? 84 : 62, m.y < 420 ? 24 : 40], animate: gerak === true});
}
function pulang() { pasLayar(true); }
$('cHome').onclick = pulang;
let mOn = false, mPts = [], mLine = L.polyline([], {color: '#fbbf24', weight: 3, dashArray: '6 4'}), mDots = L.layerGroup();
const msrDraw = () => { mLine.setLatLngs(mPts); mDots.clearLayers(); mPts.forEach(p => mDots.addLayer(L.circleMarker(p, {radius: 4, color: '#fbbf24', fillOpacity: 1, interactive: false}))); let d = 0; for (let i = 1; i < mPts.length; i++) d += map.distance(mPts[i - 1], mPts[i]); $('msrT').textContent = d >= 1000 ? fmt(d / 1000, 3) + ' km' : fmt(d, 1) + ' m'; };
const msrSet = on => { mOn = on; $('msr').hidden = !on; $('cMsr').classList.toggle('on', on); $('cMsr').setAttribute('aria-pressed', String(on)); if (on) { mLine.addTo(map); mDots.addTo(map); map.getContainer().style.cursor = 'crosshair'; } else { mPts = []; msrDraw(); map.removeLayer(mLine); map.removeLayer(mDots); map.getContainer().style.cursor = ''; } };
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
  document.body.classList.toggle('nop', !buka);
  $('bLipat').setAttribute('aria-label', buka ? 'Sembunyikan panel' : 'Tampilkan panel'); $('bLipat').title = $('bLipat').getAttribute('aria-label'); $('bLipat').setAttribute('aria-expanded', String(buka));
  const lebar = () => { document.body.classList.toggle('sempit', buka); map.invalidateSize({pan: false}); };
  if (!buka || diam) lebar(); else pnT = setTimeout(lebar, GESER);
  if (diam) { void side.offsetWidth; requestAnimationFrame(() => document.body.classList.remove('diam')); }
}
const panelBuka = () => !document.body.classList.contains('nop');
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

/* ---------- Gerak & transisi (js/gerak.js) ---------- */
const GR = window.GERAK({L, $, map, G, byId, tiba, terang: () => pipaColor('#ffffff') !== '#ffffff', tenang: () => matchMedia('(prefers-reduced-motion:reduce)').matches});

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

/* '' = memuat, 'ok', 'gagal'. Saat gagal panel tidak menampilkan angka 0, supaya tidak dikira memang belum ada foto. */
let fotoSt = '';
function loadFoto() {
  fetch(C.FOTO_URL + '?mode=foto', {cache: 'no-store'}).then(r => r.json()).then(a => {
    if (!Array.isArray(a)) throw 0; fotoSt = 'ok'; FOTOS = a.filter(p => p && p.id && isFinite(p.lat) && isFinite(p.lng)).map(p => { p.lat = +p.lat; p.lng = +p.lng; p.day = /^\d{4}-\d{2}-\d{2}$/.test(p.tg || '') ? p.tg : ymd(p.w); delete p._l; return p; });
    renderFoto();
  }).catch(() => { if (fotoSt !== 'ok') fotoSt = 'gagal'; toast('Gagal memuat daftar foto'); renderFoto(); });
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
  const all = FOTOS.filter(p => fIn(p) && zFoto(p)), vis = fJ ? all.filter(p => jenisKey(p.j) === fJ) : all, grp = new Map();
  aktivitas(all, vis);
  vis.forEach(p => { const l = fLink(p), key = l ? 'id:' + l.id : 'g:' + p.lat.toFixed(4) + ',' + p.lng.toFixed(4); if (!grp.has(key)) grp.set(key, {l, list: [], ll: l ? l.ll : [p.lat, p.lng]}); grp.get(key).list.push(p); });
  grp.forEach(o => {
    o.list.sort(fSort);
    L.marker(o.ll, {pane: 'pFoto', icon: L.divIcon({className: '', html: '<div class="fmk" style="background:' + JW[jenisKey(o.list[0].j)] + '"><span style="color:' + tinta(JW[jenisKey(o.list[0].j)]) + '">' + o.list.length + '</span></div>', iconSize: [30, 30], iconAnchor: [4, 30], popupAnchor: [11, -28]}), alt: (o.l ? o.l.id : 'Titik GPS') + ', ' + o.list.length + ' foto', title: ''})
      .bindTooltip((o.l ? o.l.id : 'Titik GPS') + ' · ' + o.list.length + ' foto · ' + dTxt(o.list[0].day), {direction: 'right'})
      .bindPopup(() => o.l ? popTitik(o.l) : popGps(o), POP).addTo(G.foto);
  });
  const w = fWin();
  $('dInfo').innerHTML = fotoSt === 'gagal' ? 'Daftar foto belum bisa dimuat' : !fotoSt && C.FOTO_URL ? 'Memuat foto…' : vis.length + ' foto<span>' + (fDays >= 9999 ? ' (semua)' : fDays > 1 ? ' · ' + dTxt(w.a) + ' – ' + dTxt(w.b) : ' · ' + dTxt(w.b)) + '</span>';
  topRender(); if (!$('gal').hidden) galRender(); if (PRS) PRS.segar();
}
function aktivitas(all, vis) {
  const cnt = {}; all.forEach(p => { const k = jenisKey(p.j); cnt[k] = (cnt[k] || 0) + 1; });
  const max = Math.max(1, ...Object.values(cnt));
  const titik = new Set(vis.map(p => { const l = fLink(p); return l ? l.id : p.lat.toFixed(4) + ',' + p.lng.toFixed(4); })).size, org = new Set(vis.map(p => fNorm(p.n))).size;
  $('aFoto').textContent = fotoSt === 'ok' ? fmt(vis.length) : '–'; $('aUlang').hidden = fotoSt !== 'gagal';
  $('aInfo').textContent = fotoSt === 'gagal' ? 'Daftar foto belum bisa dimuat. Periksa koneksi internet.' : !fotoSt && C.FOTO_URL ? 'Memuat daftar foto…' : (fJ ? JN[fJ] + ' · ' : '') + 'foto di ' + fmt(titik) + ' titik/ruas oleh ' + fmt(org) + ' kontributor' + (C.FOTO_URL ? '' : ' · fitur foto belum aktif');
  $('actList').innerHTML = JENIS.map(([k, n, c]) => '<button type="button" class="act' + (cnt[k] ? '' : ' nol') + '" data-j="' + k + '" aria-pressed="' + (fJ === k) + '"><i style="background:' + c + '"></i><span>' + esc(n) + '</span><b>' + fmt(cnt[k] || 0) + '</b><span class="bar"><i style="width:' + ((cnt[k] || 0) / max * 100) + '%;background:' + c + '"></i></span></button>').join('');
}
const muatUlang = () => { if (!C.FOTO_URL) return; if (fotoSt !== 'ok') { fotoSt = ''; renderFoto(); loadFoto(); } if (prLama || !prSiap) loadProg(); };
$('aUlang').onclick = muatUlang; addEventListener('online', muatUlang);
$('actList').addEventListener('click', e => { const b = e.target.closest('[data-j]'); if (!b) return; fJ = fJ === b.dataset.j ? null : b.dataset.j; renderFoto(); });
function popGps(o) {
  window.__glist = o.list;
  return '<h4>Foto di titik GPS</h4><div class="sm">' + o.ll[0].toFixed(6) + ', ' + o.ll[1].toFixed(6) + ' · ' + o.list.length + ' foto</div><div class="ph">' + o.list.slice(0, 8).map(p => fImg(p, 200, 'data-lb="__g" data-fid="' + esc(p.id) + '"')).join('') + '</div>';
}

/* ----- Lightbox ----- */
let lbL = [], lbI = 0;
/* Panggung foto: foto baru masuk meluncur, foto lama keluar ke arah sebaliknya. */
const tenang = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const relImg = () => { const im = new Image(); im.draggable = false; im.referrerPolicy = 'no-referrer'; im.className = 'sl'; return im; };
function relTampil(st, src, arah, alt, kecil) {
  // bila foto tujuan sudah ikut terlihat saat digeser, gambar itu yang dilanjutkan
  const tg = arah && st.querySelector('.tg[data-s="' + arah + '"]'), im = tg || relImg(); st.querySelectorAll('.tg').forEach(x => { if (x !== im) x.remove(); }); im.classList.remove('tg'); if (tg) { im.style.transform = ''; im.remove(); }
  const lama = [...st.children]; im.alt = alt || '';
  if (kecil) { if (!tg) im.src = kecil; const hd = new Image(); hd.referrerPolicy = 'no-referrer'; hd.onload = () => { im.src = src; }; hd.src = src; } else im.src = src;
  const dari = parseFloat(st.dataset.dx) || 0; st.dataset.dx = ''; st.append(im);
  lama.slice(0, -1).forEach(x => x.remove()); const old = lama[lama.length - 1];
  if (!old) return im;
  if (!arah || tenang()) { old.remove(); return im; }
  const W = st.clientWidth + 24, o = {duration: 340, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'both'};
  old.getAnimations().forEach(x => x.cancel()); old.style.transform = '';
  old.animate([{transform: 'translateX(' + dari + 'px)'}, {transform: 'translateX(' + (-arah * W) + 'px)'}], o).onfinish = () => old.remove();
  im.animate([{transform: 'translateX(' + (arah * W + dari) + 'px)'}, {transform: 'none'}], {...o, fill: 'backwards'}); return im;
}
/* Usap foto dengan jari ke kiri/kanan. Foto sebelum/sesudahnya ikut masuk mengikuti jari; sumber(s) memberi alamat gambar tetangganya. */
function relUsap(st, pindah, banyak, sumber) {
  let d = null; const kini = () => [...st.children].reverse().find(x => !x.classList.contains('tg')), W = () => st.clientWidth + 24;
  const tetangga = s => { let t = st.querySelector('.tg[data-s="' + s + '"]'); if (!t) { t = relImg(); t.classList.add('tg'); t.dataset.s = s; t.src = sumber(s); st.prepend(t); } return t; };
  st.addEventListener('pointerdown', e => { if (e.button) return; d = {x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, on: false}; });
  st.addEventListener('pointermove', e => {
    if (!d) return; const dx = e.clientX - d.x;
    if (!d.on) { if (Math.abs(dx) < 8 || Math.abs(e.clientY - d.y) > Math.abs(dx)) return; d.on = true; st.querySelectorAll('.sl').forEach(x => x.getAnimations().forEach(a => a.finish())); st.querySelectorAll('.tg').forEach(x => x.remove()); try { st.setPointerCapture(e.pointerId); } catch (x) {} }
    d.dx = banyak() ? Math.max(-W(), Math.min(W(), dx)) : dx * .25; const k = kini(); if (!k) return; k.style.transform = 'translateX(' + d.dx + 'px)';
    if (banyak()) { const s = d.dx < 0 ? 1 : -1; tetangga(s).style.transform = 'translateX(' + (s * W() + d.dx) + 'px)'; const l = st.querySelector('.tg[data-s="' + -s + '"]'); if (l) l.style.transform = 'translateX(' + -s * W() + 'px)'; }
  });
  // tanpa ini peramban menganggap usapan cepat sebagai gulir, lalu mengabaikan ketukan tombol sesaat sesudahnya
  st.addEventListener('touchmove', e => { if (d && d.on && e.cancelable) e.preventDefault(); }, {passive: false});
  const lepas = e => { if (!d) return; const g = d; d = null; if (!g.on || !kini()) return; const laju = Math.abs(g.dx) / Math.max(1, performance.now() - g.t);
    if (e.type === 'pointerup' && banyak() && (Math.abs(g.dx) > Math.min(90, st.clientWidth * .18) || (laju > .4 && Math.abs(g.dx) > 24))) { st.dataset.dx = g.dx; pindah(g.dx < 0 ? 1 : -1); return; }
    const k = kini(), o = {duration: tenang() ? 0 : 220, easing: 'ease-out'}; k.style.transform = ''; k.animate([{transform: 'translateX(' + g.dx + 'px)'}, {transform: 'none'}], o);
    st.querySelectorAll('.tg').forEach(t => { const a = t.style.transform, z = 'translateX(' + t.dataset.s * W() + 'px)'; t.style.transform = z; t.animate([{transform: a}, {transform: z}], o).onfinish = () => { if (t.classList.contains('tg')) t.remove(); }; }); };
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
$('lbP').onclick = () => lbShow(lbI - 1, -1); $('lbN').onclick = () => lbShow(lbI + 1, 1); relUsap($('lbS'), s => lbShow(lbI + s, s), () => lbL.length > 1, s => drv(lbL[(lbI + s + lbL.length) % lbL.length].id, 400)); $('lbX').onclick = () => { $('lb').hidden = true; };
/* Unduh foto ukuran asli langsung ke perangkat; bila gagal, pakai tautan unduh Google Drive. */
let lbNow = null;
$('lbD').onclick = async () => {
  const p = lbNow, b = $('lbD'); if (!p || b.disabled) return; b.disabled = true; b.classList.add('muat');
  const a = document.createElement('a'); let u = '';
  try {
    const r = await fetch('https://lh3.googleusercontent.com/d/' + encodeURIComponent(p.id) + '=s0'); if (!r.ok) throw 0;
    const bl = await r.blob(); if (!/^image\//.test(bl.type)) throw 0;
    u = URL.createObjectURL(bl); a.href = u; a.download = ['CWIS-05', p.tg, p.n || 'Tanpa-nama', p.k || 'GPS', String(p.id).slice(-5)].join('_').replace(/[^\w.-]+/g, '-') + (bl.type === 'image/png' ? '.png' : '.jpg');
  } catch (e) { a.href = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(p.id); a.target = '_blank'; a.rel = 'noopener'; }
  document.body.append(a); a.click(); a.remove(); if (u) setTimeout(() => URL.revokeObjectURL(u), 30000);
  b.disabled = false; b.classList.remove('muat');
};
$('lb').addEventListener('click', e => { if (e.target === $('lb')) $('lb').hidden = true; });
document.addEventListener('keydown', e => { if ($('lb').hidden) return; if (e.key === 'Escape') $('lb').hidden = true; else if (lbL.length > 1 && e.key === 'ArrowLeft') lbShow(lbI - 1, -1); else if (lbL.length > 1 && e.key === 'ArrowRight') lbShow(lbI + 1, 1); });

const fNorm = x => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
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
  $('lb').hidden = true; map.closePopup(); $('gal').hidden = false; $('galC').value = GAL.cari; galRender(); $('galL').scrollTop = 0;
}
function galRender() {
  const semua = [...FOTOS].sort(fSort), org = orangList(), isi = (id, awal, L, v) => { $(id).innerHTML = '<option value="">' + awal + '</option>' + L.map(([k, n]) => '<option value="' + esc(k) + '">' + esc(n) + '</option>').join(''); $(id).value = v; };
  isi('galO', 'Kontributor', org.map(o => [o.k, o.n + ' (' + o.list.length + ')']), GAL.org);
  isi('galJ', 'Pekerjaan', JENIS.filter(x => semua.some(p => jenisKey(p.j) === x[0])).map(x => [x[0], x[1]]), GAL.jenis);
  isi('galB', 'Bulan', [...new Set(semua.map(p => p.day.slice(0, 7)))].sort().reverse().map(b => [b, blnTxt(b)]), GAL.bulan);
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
    : '<div class="gk"><b>' + (semua.length ? 'Tidak ada foto yang cocok' : fotoSt === 'gagal' ? 'Daftar foto belum bisa dimuat' : fotoSt ? 'Belum ada foto' : 'Memuat daftar foto…') + '</b><p class="sm">' + (semua.length ? 'Ubah saringan atau kata kunci.' : fotoSt === 'gagal' ? 'Periksa koneksi internet, lalu tekan Muat ulang di panel Aktivitas lapangan.' : 'Foto yang diunggah akan tampil di sini.') + '</p></div>');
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
/* Dua cara masuk: 'cam' = tombol shutter (lokasi selalu dari GPS saat ini), 'file' = tombol unggah (lokasi dari ID titik atau GPS di dalam file). */
let fMode = 'file', fIdMau = '', fPilih = false;
const fRadio = v => document.querySelector('input[name=fsrc][value=' + v + ']'), fSrc = () => fMode === 'cam' ? 'gps' : (document.querySelector('input[name=fsrc]:checked') || {}).value;
const WM_LOGO = new Image(); WM_LOGO.src = 'img/logo_wm.png'; // resolusi lebih besar daripada logo di halaman, supaya tajam di foto
const WM_LG = [[0, 264], [314, 292]]; // [x, lebar] logo KMU dan Abipraya di dalam gambar (tinggi penuh)
function fBoleh() {
  if (TAMU) { toast('Mode lihat saja: masuk dengan kode akses untuk mengunggah foto'); return false; }
  if (!C.FOTO_URL) { toast('Fitur foto belum aktif. Isi FOTO_URL di js/config.js (lihat panduan setup).'); return false; }
  return true;
}
/* Langsung membuka kamera / pemilih foto; formulir baru muncul setelah ada fotonya. */
function fMulai(mode, id) {
  if (!fBoleh()) return;
  fMode = mode; fIdMau = id || ''; fGps = null;
  fAmbil();
}
function fAmbil() { if (fMode === 'cam') { fMotret = true; fLoc(!$('up').hidden); } $(fMode === 'cam' ? 'fFc' : 'fFg').click(); }
function openUp() {
  if (!fBoleh()) return;
  map.closePopup(); if (mOn) msrSet(false);
  const t = ymd(new Date()); $('fTgl').max = t; $('fTgl').min = dPlus(t, -60); $('fTgl').value = t;
  $('fNama').value = LS('nama'); $('fMsg').textContent = '';
  $('fId').value = fIdMau; fPilih = false; fRadio(fIdMau ? 'id' : 'exif').checked = true;
  $('up').hidden = false; $('up').querySelector('.cbd').scrollTop = 0; fTata(); fThumbs(); fRefresh();
}
function fTata() { const cam = fMode === 'cam'; $('fLocCam').hidden = !cam; $('fTglL').hidden = cam; $('fLocFile').hidden = cam; $('fWmInfo').hidden = !cam; $('upH').textContent = cam ? 'Foto dokumentasi dari kamera' : 'Unggah foto dokumentasi'; }
/* Foto kamera tidak tersimpan di tempat lain, jadi tanya dulu sebelum formulir ditutup. */
function fMintaTutup() {
  if (fBusy) return; const n = fFiles.filter(f => f._cam).length; if (!n) { fClose(); return; }
  $('tnT').textContent = n + ' foto kamera belum diunggah dan akan hilang bila formulir ini ditutup.'; $('tny').hidden = false;
}
$('tnL').onclick = () => { $('tny').hidden = true; }; $('tnB').onclick = () => { $('tny').hidden = true; fClose(); };
function fClose() { if (fBusy) return; fMotret = false; fLocStop(); $('up').hidden = true; fFiles = []; fThumbs(); }
function fTitik() { const v = $('fId').value.trim().toLowerCase(); return v ? byId.get(v) || null : null; }
function fRefresh() {
  const q = fTitik(); $('fIdN').textContent = q ? q.id : '(isi ID di atas)';
  const f = fFiles.filter(x => x._cam).pop(), g = f && f._gps;
  $('fLs').textContent = g ? 'Lokasi saat foto diambil: ' + g.lat.toFixed(6) + ', ' + g.lng.toFixed(6) + ' · akurasi ±' + g.acc + ' m' + (g.acc > C.AKURASI_PERINGATAN_M ? (f._kunci ? ' — akurasi rendah. Bila perlu, hapus lalu ulangi fotonya di tempat terbuka.' : ' — masih mencari yang lebih akurat, tetap di tempat foto diambil.') : '')
    : f && f._kunci ? 'GPS tidak didapat saat foto diambil. Isi ID titik di atas supaya koordinat titik itu yang dipakai, atau ulangi fotonya.'
    : fGagal ? 'GPS belum didapat. Aktifkan lokasi HP dan tetap di tempat foto diambil.' : 'Mencari lokasi GPS… tetap di tempat foto diambil.';
  fJalanInfo();
}
/* Lokasi foto kamera = posisi saat foto diambil, disimpan per foto dan DIKUNCI (f._kunci): GPS yang berubah sesudahnya tidak mengubahnya.
   GPS dipantau sejak tombol shutter ditekan. Saat aplikasi kamera terbuka browser sering menjeda GPS, jadi:
   - ada posisi yang baru (<= GPS_BARU) dan akurat saat foto diambil -> langsung dikunci;
   - belum ada, sudah lama, atau kasar -> dipakai posisi akurat PERTAMA sesudah kembali dari kamera, paling lama GPS_TUNGGU. Setelah itu dikunci apa adanya. */
const GPS_BARU = 15000, GPS_TUNGGU = 30000, gpsBaik = g => g.acc <= C.AKURASI_PERINGATAN_M;
let fWatch = null, fMulaiT = 0, fUlangT = 0, fMotret = false, fGagal = false;
const fMenunggu = () => fFiles.some(f => f._cam && !f._kunci);
function fLocStop() { clearTimeout(fUlangT); if (fWatch !== null) navigator.geolocation.clearWatch(fWatch); fWatch = null; }
function fKunci(semua) { const now = Date.now(); fFiles.forEach(f => { if (f._cam && !f._kunci && (semua || now - f._t >= GPS_TUNGGU)) f._kunci = true; }); if (!fMotret && !fMenunggu()) fLocStop(); }
function fLoc(ulang) {
  clearTimeout(fUlangT); if (!ulang) { $('fLs').textContent = 'Mencari lokasi GPS…'; fGagal = false; } fMulaiT = Date.now();
  if (!navigator.geolocation) { fGagal = true; fRefresh(); return; }
  fLocStop();
  fWatch = navigator.geolocation.watchPosition(p => {
    const now = Date.now(), w = p.timestamp, g = {lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy), w: w <= now && now - w < 600000 ? w : now};
    fGagal = false; if (!fGps || gpsBaik(g) || g.acc <= fGps.acc || g.w - fGps.w > GPS_BARU) fGps = g;
    fKunci();
    fFiles.forEach(f => { if (!f._cam || f._kunci || g.w < f._t - GPS_BARU) return; if (gpsBaik(g)) { f._gps = g; f._kunci = true; } else if (!f._gps || g.acc < f._gps.acc) f._gps = g; });
    if (fMotret) { if (now - fMulaiT > 120000) fLocStop(); } else if (!fMenunggu()) fLocStop();
    if (!$('up').hidden) fRefresh();
  }, () => { fGagal = true; fKunci(); fRefresh(); clearTimeout(fUlangT); if (fMenunggu()) fUlangT = setTimeout(() => { if (fMenunggu() && !$('up').hidden) fLoc(true); }, 4000); }, {enableHighAccuracy: true, timeout: 20000, maximumAge: 0});
}
/* Alamat menurut koordinat. Kelurahan, kecamatan, kota: dari batas kelurahan di js/wilayah.js (tepat menurut titik GPS, juga saat offline);
   di luar wilayah itu dari OpenStreetMap. Nama jalan: OpenStreetMap, cadangannya rekap ruas pipa terdekat. */
const LOK = new Map(), jlSingkat = t => String(t).replace(/^Jalan\s+/i, 'Jl. ').replace(/^Gang\s+/i, 'Gg. ');
const BATAS_KEL = (window.WILAYAH_BATAS || '').split('\n').filter(Boolean).map(b => { const [kel, kec, t] = b.split('|'); return {kel, kec, p: t.split(' ').map(c => c.split(',').map(Number))}; });
function wilayahBatas(ll) {
  const x = (ll.lng - 110) * 1e5, y = (-ll.lat - 6) * 1e5;
  const w = BATAS_KEL.find(({p}) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; });
  return w ? w.kel + ', ' + w.kec + ', Kota Semarang' : '';
}
function jalanRekap(ll) {
  let best = 25, n = ''; const kx = 111320 * Math.cos(ll.lat * Math.PI / 180), ky = 110574;
  PIPA.features.forEach(f => { if (!f.properties.jalan) return; const c = f.geometry.coordinates;
    for (let i = 1; i < c.length; i++) { const ax = (c[i - 1][0] - ll.lng) * kx, ay = (c[i - 1][1] - ll.lat) * ky, dx = (c[i][0] - c[i - 1][0]) * kx, dy = (c[i][1] - c[i - 1][1]) * ky, q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / q)) : 0, d = Math.hypot(ax + t * dx, ay + t * dy); if (d < best) { best = d; n = f.properties.jalan; } } });
  return n;
}
function lokasiDi(ll) {
  const k = ll.lat.toFixed(5) + ',' + ll.lng.toFixed(5); if (LOK.has(k)) return LOK.get(k);
  const p = (async () => {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 5000); let jalan = '', wil = '';
    try {
      const j = await (await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&accept-language=id&lat=' + ll.lat + '&lon=' + ll.lng, {signal: ac.signal})).json(), a = j.address || {}, nm = a.road || a.pedestrian || a.footway || a.path;
      if (nm && L.latLng(ll.lat, ll.lng).distanceTo([+j.lat, +j.lon]) <= 40) jalan = jlSingkat(nm);
      const kel = a.suburb || a.village || a.quarter, kec = a.district || a.city_district || a.subdistrict || a.municipality, kota = a.city || a.regency || a.county || a.town;
      if (kel && kec && kota) wil = [kel, kec, kota].join(', ');
    } catch (e) { LOK.delete(k); } finally { clearTimeout(t); }
    return {jalan: jalan || jalanRekap(ll), wil: wilayahBatas(ll) || wil || C.WILAYAH};
  })();
  LOK.set(k, p); return p;
}
/* Titik yang dipakai untuk mencari alamat sebuah foto kamera. */
const fLL = f => f._gps || (fTitik() ? {lat: fTitik().ll[0], lng: fTitik().ll[1]} : null);
let fJn = 0;
async function fJalanInfo() { const n = ++fJn, f = fFiles[fFiles.length - 1], ll = fMode === 'cam' && f ? fLL(f) : null; $('fJl').textContent = ''; if (!ll) return; const j = await lokasiDi(ll); if (n === fJn) $('fJl').textContent = 'Alamat: ' + (j.jalan ? j.jalan + ', ' : '') + j.wil; }
/* Koordinat GPS di dalam file dibaca begitu foto dipilih, jadi petugas langsung tahu pilihan mana yang bisa dipakai. */
async function fExif() {
  if (fMode !== 'file' || !fFiles.length) { $('fEx').textContent = ''; return; }
  const L0 = fFiles.slice(); L0.forEach(f => { if (!f._ex) f._ex = exifGps(f); }); const ex = await Promise.all(L0.map(f => f._ex)); if (L0.length !== fFiles.length) return;
  const n = ex.filter(Boolean).length, t = ex.length;
  $('fEx').textContent = n === t ? (t > 1 ? 'Semua foto' : 'Foto ini') + ' menyimpan koordinat GPS.' : n ? n + ' dari ' + t + ' foto menyimpan koordinat GPS. Sisanya memakai koordinat titik, jadi isi juga ID di atas.' : (t > 1 ? 'Foto-foto ini' : 'Foto ini') + ' tidak menyimpan koordinat GPS. Isi ID titik di atas.';
  if (!fPilih) fRadio(n && !fTitik() ? 'exif' : 'id').checked = true;
}
function fThumbs() {
  const w = $('fTh'); w.innerHTML = ''; $('fTip').hidden = !fFiles.length; fExif();
  fFiles.forEach((f, i) => { const d = document.createElement('div'), im = new Image(), b = document.createElement('button'); im.src = URL.createObjectURL(f); im.alt = 'Lihat foto ' + (i + 1); im.tabIndex = 0; im.setAttribute('role', 'button'); im.onclick = () => pvShow(i); im.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pvShow(i); } }; b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', 'Hapus foto'); b.onclick = () => { fFiles.splice(i, 1); fThumbs(); fRefresh(); }; d.append(im, b); if (f._cam) { const s = document.createElement('span'); s.className = 'wm'; s.textContent = 'WM'; d.append(s); } w.append(d); });
  if (fFiles.length < C.FOTO_MAKS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'tbh'; b.setAttribute('aria-label', 'Tambah foto'); b.title = 'Tambah foto'; b.innerHTML = '<svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'; b.onclick = fAmbil; w.append(b); }
}
function fAdd(list) {
  let skip = 0; [...list].forEach(f => { if (!/^image\//.test(f.type)) { skip++; return; } if (fFiles.length >= C.FOTO_MAKS) { skip++; return; } fFiles.push(f); });
  if (skip) toast(skip + ' berkas dilewati (bukan gambar atau melebihi ' + C.FOTO_MAKS + ' foto)'); fThumbs();
}
$('fFc').onchange = e => {
  const now = Date.now(), fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
  // di HP tombol ini pasti membuka kamera; di laptop yang terbuka adalah pemilih berkas, jadi foto lama diperlakukan sebagai unggahan biasa
  fs.forEach(f => { if (iOS || droid || !f.lastModified || Math.abs(now - f.lastModified) < 5 * 60 * 1000) { f._cam = true; f._t = new Date(now); f._gps = fGps ? {...fGps} : null; f._kunci = !!fGps && gpsBaik(fGps) && now - fGps.w <= GPS_BARU; } });
  fMotret = false;
  if (!fs.every(f => f._cam)) { fMode = 'file'; toast('Bukan foto kamera, jadi pilih lokasinya di formulir'); }
  if ($('up').hidden) openUp(); else fTata();
  fAdd(fs); if (fMode !== 'cam') return;
  if (fMenunggu()) { fLoc(true); setTimeout(() => { fKunci(); if (!$('up').hidden) fRefresh(); }, GPS_TUNGGU + 200); } else fLocStop();
  fRefresh();
};
$('fFg').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; if ($('up').hidden) openUp(); fAdd(fs); };
document.querySelectorAll('input[name=fsrc]').forEach(x => { x.onchange = () => { fPilih = true; }; });
$('fId').oninput = () => { fRefresh(); if (fMode === 'file') fExif(); }; $('upX').onclick = $('fBatal').onclick = fMintaTutup; $('fKirim').onclick = fKirim;
$('bFoto').onclick = () => fMulai('cam'); $('bUnggah').onclick = () => fMulai('file');
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('prg').hidden) pgTutup(); else if (!$('tny').hidden) $('tny').hidden = true; else if (!$('pv').hidden) pvTutup(); else if (!$('up').hidden) fMintaTutup(); else if (!$('tour').hidden) tourClose(); else if (!$('pasang').hidden) $('pasang').hidden = true; else if (!ovBuka() && document.querySelector('.leaflet-popup')) map.closePopup(); });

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
/* Perkecil + kompres + watermark, hasil base64 JPEG. Sisi pendek foto (tinggi landscape / lebar portrait) menjadi FOTO_PENDEK_PX; foto lebih kecil tidak diperbesar. */
async function fKanvas(file, wm) {
  let bm; try { bm = await createImageBitmap(file, {imageOrientation: 'from-image'}); } catch (e) { bm = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
  const w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight, k = Math.min(1, C.FOTO_PENDEK_PX / Math.min(w, h), 5600 / Math.max(w, h)), c0 = document.createElement('canvas');
  let c = c0; c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  if (wm) { try { await Promise.all([document.fonts.load('700 30px Geist'), document.fonts.load('500 30px Geist')]); } catch (e) {} c = wmGambar(c, wm); }
  return c;
}
const fBlob = async (file, wm) => { const c = await fKanvas(file, wm); return new Promise(r => c.toBlob(r, 'image/jpeg', .85)); };
const fB64 = blob => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = no; fr.readAsDataURL(blob); });
/* ----- Simpan ke Ponsel -----
   Setelah unggahan foto kamera selesai (atau gagal), pop up menawarkan salinan fotonya. Pilihan ini boleh dilewati. */
const jamFoto = f => new Date(f._t).toLocaleTimeString('en-GB', {timeZone: C.TZ, hour12: false}).replace(/:/g, '');
const namaFoto = f => [ymd(f._t), $('fNama').value.trim() || 'Tanpa-nama', $('fId').value.trim() || 'GPS', jamFoto(f)].join('_').replace(/[^\p{L}\p{N}_.-]+/gu, '-') + '.jpg';
let smp = []; const PERANTI = matchMedia('(pointer:coarse)').matches ? 'Ponsel' : 'Perangkat';
const fTampung = (f, blob) => { smp.push(new File([blob], namaFoto(f), {type: 'image/jpeg'})); f._tampung = true; };
/* Lokasi di watermark: nama jalan, lalu kelurahan-kecamatan-kota, lalu koordinat dan titik (yang diisi petugas, atau manhole terdekat dalam radius kait). */
function wmLokasi(q, gps, {jalan, wil}) {
  const nm = o => o.t === 'pipa' && o.dari && o.ke ? o.dari + ' – ' + o.ke : o.id;
  let t = q ? nm(q) : ''; if (!q && gps) { let r = null, best = C.RADIUS_KAIT_M; const g = L.latLng(gps.lat, gps.lng); byId.forEach(o => { if (o.t !== 'mh') return; const d = g.distanceTo(o.ll); if (d < best) { best = d; r = o; } }); if (r) t = 'Dekat ' + r.id; }
  return {jalan, wil, titik: t};
}
/* Watermark: pita yang DITEMPEL di bawah foto (kanvas dipanjangkan), jadi tidak ada bagian foto yang tertutup.
   Empat kelompok (lokasi, pekerjaan, waktu, kontributor): selalu satu baris empat kolom, dengan kedua logo berdampingan di kiri. Di foto
   portrait rancangannya lebih sempit supaya huruf tetap cukup besar. Tiap kelompok berisi
   label kecil, isi utama tebal, lalu rincian. Keterangan panjang pindah ke baris sendiri selebar pita. Teks TIDAK PERNAH dipotong: yang tidak muat
   turun ke baris berikutnya dan tinggi pita mengikuti isinya. Ukuran memakai satuan rancangan. */
const WM_IK = {
  lok: 'M12 1a8 8 0 0 0-8 8c0 5.6 8 14 8 14s8-8.4 8-14a8 8 0 0 0-8-8zM12 5.8a3.2 3.2 0 1 1 0 6.4a3.2 3.2 0 1 1 0-6.4z',
  krj: 'M9.5 4.5h5v7h1.2V5.3A7.5 7.5 0 0 1 19.7 12v3H4.3v-3a7.5 7.5 0 0 1 4-6.700v6.200h1.200zM2.500 16.500h19v2.600h-19z',
  wkt: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM12 4.600a7.400 7.400 0 1 1 0 14.800a7.400 7.400 0 1 1 0-14.800zM10.800 7h2.400v4.500l3.300 2-1.200 2-4.500-2.700z',
  org: 'M12 3a4.500 4.500 0 1 1 0 9a4.500 4.500 0 1 1 0-9zM3.500 21c0-4.600 3.800-7 8.500-7s8.500 2.400 8.500 7z',
  ket: 'M4 4h16v2.600H4zM4 10.700h16v2.600H4zM4 17.400h10V20H4z'
};
function wmGambar(foto, wm) {
  const tegak = foto.height > foto.width, W = tegak ? 1640 : 1960, LG = tegak ? 252 : 304, GR = 6, k = foto.width / W;
  const F = 'Geist,Arial,"Helvetica Neue",Roboto,sans-serif', KN = '#ffd200', PT = '#fff', RD = '#ccd7f0', c = document.createElement('canvas'), g = c.getContext('2d');
  const fnt = (px, b) => b + ' ' + px + 'px ' + F, TEPI = tegak ? 28 : 38, SELA = tegak ? 42 : 52, PAD = 23, LBL = 17, UT = 27, RC = 21, X0 = LG + GR + TEPI, LB = W - TEPI - X0;
  /* Memecah teks menurut lebar. Bila hanya lewat sedikit, huruf dikecilkan paling banyak 10% supaya tetap satu baris. */
  const pecah = ([t, px, b, warna], maxW) => {
    t = String(t || '').trim(); if (!t) return [];
    g.font = fnt(px, b); const w0 = g.measureText(t).width; if (w0 > maxW && w0 * .9 <= maxW) { px = px * maxW / w0 * .998; g.font = fnt(px, b); }
    const muat = x => g.measureText(x).width <= maxW, out = []; let s = '';
    for (let w of t.split(/[ \t\n]+/)) { // spasi tetap (\u00a0) tidak dipisah, kecuali katanya sendiri terlalu panjang
      if (muat(s ? s + ' ' + w : w)) { s = s ? s + ' ' + w : w; continue; }
      if (s) { out.push(s); s = ''; }
      while (!muat(w)) { let n = w.length - 1; while (n > 1 && !muat(w.slice(0, n))) n--; out.push(w.slice(0, n)); w = w.slice(n); }
      s = w;
    }
    if (s) out.push(s); return out.map(x => ({t: x, px, b, warna, muat: g.measureText(x).width <= maxW + .5}));
  };
  const t = wm.t, tl = o => t.toLocaleDateString('id-ID', {timeZone: C.TZ, ...o}), jam = t.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: C.TZ}).replace(/\./g, ':');
  const arah = (v, p, n) => Math.abs(v).toFixed(6) + '° ' + (v < 0 ? n : p);
  const utuh = x => String(x || '').replace(/ /g, '\u00a0'), wil = String(wm.wil || '').split(', ').map(utuh).join(', '), titik = utuh(wm.titik).replace(/\u00a0–\u00a0/, '\u00a0– ');
  // lebar kolom (jumlahnya = LB dikurangi sela)
  const L4 = LB - SELA * 3, [wLok, wKrj, wWkt, wOrg] = (tegak ? [.325, .265, .21, .2] : [.31, .3, .19, .2]).map(x => Math.round(L4 * x));
  const sel = (id, judul, isi, w) => ({id, judul, w, baris: isi.flatMap(x => pecah(x, w))});
  const S = {
    lok: sel('lok', 'Lokasi', [[wm.jalan || wil, UT, 700, PT], ...(wm.jalan ? [[wil, RC, 500, RD]] : []), ...(wm.gps ? [[utuh(arah(wm.gps.lat, 'N', 'S') + ', ' + arah(wm.gps.lng, 'E', 'W')) + (wm.gps.acc ? ' (±' + utuh(wm.gps.acc + ' m)') : ''), RC, 500, RD]] : [['Koordinat tidak tersedia', RC, 500, RD]]), [titik, RC, 600, PT]], wLok),
    wkt: sel('wkt', 'Waktu', [[tl({day: 'numeric', month: 'long', year: 'numeric'}), UT, 700, PT], [tl({weekday: 'long'}) + ', ' + jam + ' WIB', RC, 500, RD]], wWkt),
    krj: sel('krj', 'Pekerjaan', [[wm.jenis || '-', UT, 700, PT], [wm.ket, RC, 500, RD]], wKrj),
    org: sel('org', 'Kontributor', [[wm.nama || '-', UT, 700, PT], [wm.alat, RC, 500, RD]], wOrg)
  };
  const grup = [[S.lok, S.krj, S.wkt, S.org]];
  // keterangan yang butuh lebih dari 2 baris (portrait: 3) di kolomnya dipindah ke baris selebar pita
  if (S.krj.baris.filter(o => o.warna === RD).length > (tegak ? 3 : 2)) { S.krj.baris = S.krj.baris.filter(o => o.warna !== RD); S.ket = sel('ket', 'Keterangan', [[wm.ket, RC, 500, RD]], LB); grup.push([S.ket]); }
  const tb = o => Math.round(o.px * (o.px > 24 ? 1.22 : 1.36)), JL = LBL + 13, tSel = s => JL + s.baris.reduce((a, o) => a + tb(o), 0) + 5, tGr = grup.map(b => Math.max(...b.map(tSel)));
  const H = PAD * 2 + tGr.reduce((a, b) => a + b, 0) + (grup.length - 1) * 31, Hp = Math.round(H * k);
  c.width = foto.width; c.height = foto.height + Hp;            // mengubah ukuran mengosongkan kanvas, jadi foto digambar sesudahnya
  g.drawImage(foto, 0, 0);
  g.save(); g.translate(0, foto.height); g.scale(k, Hp / H); g.textBaseline = 'alphabetic';
  g.fillStyle = '#001f6b'; g.fillRect(0, 0, W, H);
  // blok logo
  g.fillStyle = '#fff'; g.fillRect(0, 0, LG, H); g.fillStyle = KN; g.fillRect(LG, 0, GR, H);
  if (WM_LOGO.naturalWidth) {
    const hs = WM_LOGO.naturalHeight, gb = (sx, sw, x, y, h) => g.drawImage(WM_LOGO, sx, 0, sw, hs, x, y, sw * h / hs, h);
    const tp = tegak ? 22 : 28, sl = tegak ? 18 : 22, h = (LG - 2 * tp - sl) * hs / (WM_LG[0][1] + WM_LG[1][1]); let x = tp;
    WM_LG.forEach(([sx, sw]) => { gb(sx, sw, x, (H - h) / 2, h); x += sw * h / hs + sl; });
  }
  let y = PAD;
  grup.forEach((b, i) => {
    if (i) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(X0, y + 14, LB, 1.5); y += 31; }
    let x = X0;
    b.forEach((s, n) => {
      if (n) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x - SELA / 2 - 1, y, 1.5, tGr[i]); }
      g.save(); g.translate(x, y - 1); g.scale(20 / 24, 20 / 24); g.fillStyle = KN; g.fill(new Path2D(WM_IK[s.id]), 'evenodd'); g.restore();
      g.font = fnt(LBL, 600); g.fillStyle = KN; g.fillText(s.judul, x + 28, y + LBL - 1);
      let yy = y + JL; s.baris.forEach((o, m) => { if (m && o.b !== 700 && s.baris[m - 1].b === 700) yy += 5; g.font = fnt(o.px, o.b); g.fillStyle = o.warna; g.fillText(o.t, x, yy + tb(o) * .78); yy += tb(o); });
      x += s.w + SELA;
    });
    y += tGr[i];
  });
  if (window.WM_UJI) window.WM_UJI.push({H, W, sel: [S.lok, S.wkt, {baris: S.krj.baris.concat(S.ket ? S.ket.baris : [])}, S.org].map(s => s.baris.map(o => [o.t, o.muat]))});
  g.restore(); return c;
}
/* Data watermark menurut isian formulir saat ini (hanya foto dari tombol Ambil foto). */
async function fWm(f) {
  if (!f._cam) return null;
  const gps = f._gps; if (gps) f._kunci = true; // yang sudah dilihat di pratinjau tidak berubah lagi
  return {t: f._t, gps, jenis: $('fJenis').value, ket: $('fKet').value.trim(), nama: $('fNama').value.trim(), alat: ALAT_WM, ...wmLokasi(fTitik(), gps, fLL(f) ? await lokasiDi(fLL(f)) : {jalan: '', wil: C.WILAYAH})};
}
/* ----- Pratinjau sebelum diunggah ----- */
let pvI = 0, pvN = 0;
const PVU = new Map(); // berkas -> janji alamat gambar jadi
const pvBuat = f => { if (!PVU.has(f)) { const j = (async () => { const c = await fKanvas(f, await fWm(f)), b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); return j.u = URL.createObjectURL(b); })(); j.catch(() => {}); PVU.set(f, j); } return PVU.get(f); };
const pvLepas = f => { const j = PVU.get(f); if (!j) return; PVU.delete(f); if (j.asli) URL.revokeObjectURL(j.asli); j.then(u => URL.revokeObjectURL(u), () => {}); };
const pvTetangga = s => { const f = fFiles[(pvI + s + fFiles.length) % fFiles.length], j = pvBuat(f); return j.u || (j.asli = j.asli || URL.createObjectURL(f)); };
async function pvShow(i, arah) {
  if (!fFiles.length) { pvTutup(); return; }
  pvI = (i + fFiles.length) % fFiles.length; const f = fFiles[pvI], n = ++pvN;
  $('pv').hidden = false; $('pvC').textContent = (pvI + 1) + ' / ' + fFiles.length; $('pvP').disabled = $('pvM').disabled = fFiles.length < 2; $('pv').classList.add('muat');
  $('pvT').textContent = f._cam ? 'Tampilan ini sama dengan yang akan diunggah.' : 'Foto dari galeri diunggah tanpa watermark.';
  try {
    const u = await pvBuat(f); if (n !== pvN || $('pv').hidden) return;
    const im = relTampil($('pvS'), u, arah || 0, 'Pratinjau foto'); await im.decode().catch(() => {});
    (async () => { for (const q of [1, -1]) { const g = fFiles[(pvI + q + fFiles.length) % fFiles.length]; if (g && n === pvN && !$('pv').hidden) await pvBuat(g).catch(() => {}); } })();
  } catch (e) { if (n === pvN) $('pvT').textContent = 'Foto ini tidak bisa dibaca. Hapus lalu pilih foto lain.'; }
  if (n === pvN) $('pv').classList.remove('muat');
}
function pvTutup() { pvN++; $('pv').hidden = true; $('pvS').innerHTML = ''; [...PVU.keys()].forEach(pvLepas); }
$('pvP').onclick = () => pvShow(pvI - 1, -1); $('pvM').onclick = () => pvShow(pvI + 1, 1); relUsap($('pvS'), s => { pvShow(pvI + s, s); }, () => fFiles.length > 1, pvTetangga); $('pvX').onclick = pvTutup;
$('pvH').onclick = () => { setTimeout(pvLepas, 600, fFiles[pvI]); fFiles.splice(pvI, 1); fThumbs(); fRefresh(); pvShow(Math.min(pvI, fFiles.length - 1)); };
async function fKirim() {
  if (fBusy || TAMU) return;
  const m = $('fMsg'), nama = $('fNama').value.trim(), tg = $('fTgl').value, src = fSrc(), q = fTitik();
  const ket = $('fKet').value.trim(), jenis = $('fJenis').value;
  if (!nama) { m.textContent = 'Isi nama kontributor.'; return; }
  if (!fFiles.length) { m.textContent = 'Tambahkan foto dulu lewat tombol + di atas.'; return; }
  if ($('fId').value.trim() && !q) { m.textContent = 'ID titik tidak ditemukan. Kosongkan atau pilih dari daftar.'; return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tg)) { m.textContent = 'Isi tanggal foto.'; return; }
  if (src === 'gps' && !q && !fFiles.every(f => f._gps)) { m.textContent = fMenunggu() ? 'GPS belum didapat. Aktifkan lokasi HP dan tunggu sebentar, atau isi ID titik.' : 'Ada foto tanpa lokasi GPS saat diambil. Isi ID titik, atau hapus lalu ulangi fotonya.'; return; }
  if (src === 'id' && !q) { m.textContent = 'Isi ID titik yang valid untuk memakai koordinat titik.'; return; }
  if (src === 'exif' && !q) { const ex = await Promise.all(fFiles.map(f => f._ex || (f._ex = exifGps(f)))), n = ex.filter(x => !x).length; if (n) { m.textContent = (ex.length > 1 ? n + ' foto' : 'Foto ini') + ' tidak menyimpan koordinat GPS. Isi ID titik.'; return; } }
  fMotret = false; fKunci(true); fBusy = true; $('fKirim').disabled = true; m.textContent = ''; smp = []; fFiles.forEach(f => { f._tampung = false; });
  let ok = 0, noShare = false, lastPt = null;
  const total = fFiles.length;
  pgMulai(total);
  try {
    // kode dicek lebih dulu tanpa foto, supaya petugas langsung tahu bila server menolak
    if ((await fPost({kode_akses: KODE})).pesan === SALAH) throw {kode: true};
    LS('nama', nama);
    for (let i = 0; i < total; i++) {
      const f0 = fFiles[0]; pgFoto(i, total, f0);
      let pt, akur = '', sumber;
      if (src === 'id') { pt = {lat: q.ll[0], lng: q.ll[1]}; sumber = 'titik ' + q.id; }
      else if (src === 'exif') { const ex = await (f0._ex || exifGps(f0)); if (ex) { pt = ex; sumber = 'exif'; } else { pt = {lat: q.ll[0], lng: q.ll[1]}; sumber = 'titik ' + q.id + ' (EXIF kosong)'; } }
      else { const g = f0._gps; if (g) { pt = g; akur = g.acc; sumber = 'gps'; } else { pt = {lat: q.ll[0], lng: q.ll[1]}; sumber = 'titik ' + q.id + ' (GPS tidak tersedia)'; } }
      const wm = await fWm(f0);
      const blob = await fBlob(f0, wm); if (f0._cam) fTampung(f0, blob);
      const b64 = await fB64(blob);
      pgKirim(i, total, b64.length);
      const j = await fPost({kode_akses: KODE, nama, jam: f0._t ? jamFoto(f0) : '', kode: q ? q.id : '', tanggal: fMode === 'cam' ? ymd(f0._t) : tg, jenis, keterangan: ket, lat: pt.lat, lng: pt.lng, akurasi: akur, sumber, perangkat: ALAT, foto: b64});
      if (!j.ok) throw j.pesan === SALAH ? {kode: true} : new Error(j.pesan || 'Server menolak unggahan');
      if (j.bagikan === false) noShare = true; ok++; lastPt = pt; fFiles.shift(); fThumbs(); await pgTiba(ok, total, b64.length);
    }
    $('fKet').value = ''; fBusy = false; fClose();
    pgAkhir('ok', ok + ' foto berhasil diunggah', noShare ? 'Berbagi folder Drive gagal, sehingga gambar belum tampil di peta. Hubungi admin.' : 'Foto sudah tersimpan di Google Drive dan tampil di peta.' + (smp.length ? ' Simpan juga salinannya ke ' + PERANTI.toLowerCase() + '?' : ''));
    if (!noShare && !smp.length) PG.tutup = setTimeout(pgTutup, 2500);
    if (tg < fWin().a || tg > fWin().b) { fDate = tg; $('dTgl').value = tg; }
    loadFoto(); if (lastPt) map.setView([lastPt.lat, lastPt.lng], Math.max(map.getZoom(), 18));
  } catch (e) {
    // unggahan gagal: foto kamera yang belum terkirim tetap bisa disimpan lewat tombol di pop up
    for (const f of fFiles) { if (!f._cam || f._tampung) continue; try { fTampung(f, await fBlob(f, await fWm(f))); } catch (x) {} }
    const sudah = ok ? ' ' + ok + ' foto sudah terunggah, ' + fFiles.length + ' belum.' : '';
    if (e && e.kode) pgAkhir('gagal', 'Kode akses ditolak server', 'Foto belum diunggah. Muat ulang halaman, lalu masuk lagi dengan kode terbaru.' + sudah + (smp.length ? ' Simpan dulu fotonya ke ' + PERANTI.toLowerCase() + '.' : ''));
    else pgAkhir('gagal', 'Unggahan gagal', (e instanceof TypeError ? 'Koneksi internet terputus atau server tidak terjangkau.' : (e && e.message) || String(e)) + sudah + (smp.length ? ' Fotonya bisa disimpan dulu ke ' + PERANTI.toLowerCase() + '.' : ''));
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
  $('prg').className = 'ov jalan'; $('prg').hidden = false; $('pgH').textContent = 'Mengunggah foto'; $('pgT').textContent = 'Menghubungi server…'; $('pgC').textContent = total + ' foto'; $('pgF').removeAttribute('src'); pgBar(0);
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
function pgAkhir(jenis, judul, teks, aksi) { clearInterval(PG.iv); PG.aksi = aksi || null; $('prg').className = 'ov ' + jenis; $('pgH').textContent = judul; $('pgT').textContent = teks; $('pgX').textContent = jenis === 'ok' ? 'Selesai' : 'Tutup'; $('pgS').hidden = !smp.length; $('pgS').textContent = 'Simpan ke ' + PERANTI + (smp.length > 1 ? ' (' + smp.length + ' foto)' : ''); if (smp.length && jenis === 'ok') $('pgX').textContent = 'Tidak perlu'; $(smp.length ? 'pgS' : 'pgX').focus(); }
function pgTutup() { if (fBusy) return; clearTimeout(PG.tutup); $('prg').hidden = true; const a = PG.aksi; PG.aksi = null; if (a) a(); }
$('pgX').onclick = pgTutup;
/* iPhone hanya boleh menyimpan ke Foto lewat lembar Bagikan; Android dan laptop langsung mengunduh berkasnya. */
$('pgS').onclick = async () => {
  const b = $('pgS'); if (b.disabled || !smp.length) return; b.disabled = true;
  try {
    if (iOS && navigator.canShare && navigator.canShare({files: smp})) await navigator.share({files: smp});
    else {
      for (const f of smp) { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); await new Promise(r => setTimeout(r, 350)); }
      toast(smp.length + ' foto disimpan ke folder Download');
    }
    smp = []; pgTutup();
  } catch (e) { if (!e || e.name !== 'AbortError') toast('Foto belum tersimpan. Coba lagi.'); } finally { b.disabled = false; }
};

/* ---------- Pasang sebagai aplikasi (PWA) ---------- */
let pwaEv = null;
const pwaJalan = () => ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(x => matchMedia('(display-mode: ' + x + ')').matches) || navigator.standalone === true || document.referrer.startsWith('android-app://'), iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /Android/i.test(navigator.userAgent);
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

/* ---------- Presentasi ---------- */
PRS = window.PRESENTASI({L, $, esc, fmt, persen, dTxt, C, ITEM, itDef, prLen, prPipa, prMh, SHJ, mhShaft, PERK, drv, tenang, Lambang, jam, inisial, titikFoto, jenisKey,
  pipa: () => PIPA && PIPA.features.filter(dihitung), mh: () => MH.features.filter(dihitung), foto: () => [...FOTOS].sort(fSort), fotoSt: () => fotoSt, orang: orangList, hariIni: () => ymd(new Date()), prSiap: () => prSiap,
  fotoZona: p => { const l = fLink(p); return l && l.z ? l.z : [zDekat(p)]; }, warnaFoto: p => JW[jenisKey(p.j)],
  jenisFoto: F => JENIS.map(([id, n, c]) => ({id, n, c, k: F.filter(p => jenisKey(p.j) === id).length})).filter(x => x.k).sort((a, b) => b.k - a.k),
  dataSampai: () => { let ak = ''; PROG.forEach(q => { if (q.tg > ak) ak = q.tg; }); return !prSiap ? prLama ? 'Data progress belum bisa dimuat.' : 'Memuat data progress…' : ak ? 'Data progress sampai ' + dTxt(ak) + '.' : 'Belum ada progress yang diisi.'; },
  ubin: m => tile('World_Imagery').addTo(m), petak: (z, x, y) => ESRI + 'World_Imagery/MapServer/tile/' + z + '/' + y + '/' + x, LS, toast, tamu: () => TAMU, versi: ((document.querySelector('script[src*="js/app.js"]') || {}).src || '').split('v=')[1] || '1', muat: () => { if (C.FOTO_URL) { loadProg(); loadFoto(); } }, strip: () => stSet(true), galeri: () => galOpen()});

/* ---------- Panduan singkat ---------- */
const TOUR = [
  ['Selamat datang di WEBGIS CWIS-05', 'Peta ini menampilkan jalur pipa dan manhole proyek beserta foto dokumentasi semua jenis pekerjaan lapangan — galian pipa, jacking, manhole, sambungan rumah, test pit, pengembalian kondisi, K3 — yang terikat ke titik GPS.'],
  ['Cari & lihat titik', 'Ketik ID manhole (mis. MH-3473) atau ruas pipa (mis. P0329) di kolom cari, lalu Enter. Pakai pilihan zona untuk menampilkan satu zona pekerjaan saja. Klik manhole atau jalur pipa di peta untuk melihat detail (panjang ruas, manhole ujung, titik shaft), foto, dan tombol navigasi.'],
  ['Aktivitas lapangan', 'Panel Aktivitas lapangan merangkum foto per jenis pekerjaan pada rentang tanggal terpilih. Klik satu jenis untuk menampilkan fotonya saja di peta.'],
  ['Progress pekerjaan', 'Panel ini menampilkan persentase pekerjaan pipa dan manhole: total, per zona, dan per jenis pipa. Pilih item pekerjaannya (pemasangan, galian, urugan, dan lainnya); tanda di peta mengikuti item itu. Menu Strip map menampilkan tiap jalur pipa sebagai garis lurus, per zona atau per jenis pipa, beserta progressnya. Untuk mengisi, klik garis pipa atau manhole di peta, lalu tekan Isi progress dan isi panjang yang dikerjakan pada periodenya; kumulatifnya dihitung otomatis dan semua pengisian tersimpan di Riwayat.'],
  ['Foto lapangan', 'Tombol kamera di kanan bawah langsung membuka kamera; koordinat GPS HP dan watermark ditambahkan otomatis. Untuk foto yang sudah ada, tekan tombol unggah di kiri bawah, lalu pakai koordinat GPS di dalam file atau isi ID manhole/ruas.'],
  ['Foto per tanggal', 'Bar di atas peta mengatur tanggal dan rentang foto yang tampil. Menu Galeri menampilkan semua foto, bisa dikelompokkan dan disaring; ketuk nama kontributor untuk melihat fotonya.'],
  ['Presentasi', 'Menu Presentasi menampilkan paparan layar penuh: lingkup pekerjaan, progress total, per item, dan per zona, lalu foto lapangan. Peta bergerak mengikuti paparan. Pakai tombol panah untuk berpindah; hasilnya bisa diunduh sebagai PPTX atau PDF.']
];
let tI = 0;
function tourShow() { $('tH').textContent = TOUR[tI][0]; $('tB').innerHTML = '<p>' + esc(TOUR[tI][1]) + '</p>'; $('tN').textContent = (tI + 1) + ' / ' + TOUR.length; $('tPrev').disabled = tI === 0; $('tNext').textContent = tI === TOUR.length - 1 ? 'Selesai' : 'Berikutnya'; }
function tourOpen() { tI = 0; $('tour').hidden = false; tourShow(); }
function tourClose() { $('tour').hidden = true; LS('tour', '1'); }
$('tNext').onclick = () => { if (tI === TOUR.length - 1) tourClose(); else { tI++; tourShow(); } };
$('tPrev').onclick = () => { if (tI) { tI--; tourShow(); } };
$('tSkip').onclick = tourClose; $('bPanduan').onclick = tourOpen;
})();
