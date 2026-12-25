/* Gerak & transisi WEBGIS.
   Dipanggil dari app.js: window.GERAK(alat) mengembalikan {terbang, muat, alir}. Bagian lain bekerja sendiri dengan mengamati perubahan isi panel,
   jadi app.js tidak perlu tahu soal animasi. Semuanya mati bila perangkat memakai "kurangi gerakan". Aturan CSS-nya di akhir css/style.css. */
window.GERAK = A => {
  const {L, $, map, G, byId, tenang} = A, LUNAK = 'cubic-bezier(.16,1,.3,1)', tunda = (f, ms) => setTimeout(f, ms);
  let tiba = false, sentuh = -1e4, asal = null;
  ['pointerdown', 'change', 'keydown'].forEach(t => document.addEventListener(t, e => { sentuh = performance.now(); if (t === 'pointerdown') asal = e.target; else if (t === 'keydown') asal = document.activeElement; }, true));
  const baruDisentuh = () => performance.now() - sentuh < 700;
  const main = (el, k, o) => tenang() || !el.animate ? null : el.animate(k, {easing: LUNAK, fill: 'backwards', ...o});

  /* ---------- Peta: terbang ke tujuan ---------- */
  /* selesai() dipanggil setelah peta sampai. Bila sudah di tempatnya, langsung dipanggil. */
  function terbang(ll, z, selesai) {
    const s = selesai || (() => {});
    if (tenang()) { map.setView(ll, z); tunda(s, 300); return; }
    const p = map.latLngToContainerPoint(ll), c = map.getSize().divideBy(2);
    if (map.getZoom() === z && p.distanceTo(c) < 40) { s(); return; }
    map.once('moveend', s); map.flyTo(ll, z, {duration: .9, easeLinearity: .3});
  }
  function muat(b, o, selesai) {
    if (tenang() || o.animate === false) { map.fitBounds(b, o); return; }
    if (selesai) map.once('moveend', selesai); map.flyToBounds(b, {...o, duration: .9, easeLinearity: .3});
  }

  /* ---------- Peta: air mengalir dari hulu ke hilir ----------
     Satu gelombang cahaya menyusuri pipa menurut arah alirannya, lalu hilang. Diputar saat peta pertama tampil dan saat zona dipilih; tidak pernah berulang terus. */
  map.createPane('pAir').style.zIndex = 412; map.getPane('pAir').style.pointerEvents = 'none'; let kv = null, raf = 0;
  const henti = () => { cancelAnimationFrame(raf); raf = 0; if (kv) { kv.remove(); kv = null; } };
  function alir(fitur) {
    henti(); if (tenang() || !fitur.length || document.hidden || !map.hasLayer(G.pipa)) return;
    const hulu = new Map(), D = fitur.map(f => { const o = byId.get(String(f.properties.pipe_id).toLowerCase()) || {}, a = o.dari && byId.get(o.dari.toLowerCase()); let c = f.geometry.coordinates;
      if (a) { const j = q => Math.hypot(q[1] - a.ll[0], q[0] - a.ll[1]); if (j(c[c.length - 1]) < j(c[0])) c = c.slice().reverse(); }
      return {c, dari: o.dari, ke: o.ke, m: Math.max(1, f.properties.length_m || 1)}; });
    D.forEach(d => { if (d.ke) hulu.set(d.ke, (hulu.get(d.ke) || []).concat(d)); });
    const awal = d => { if (d.s === undefined) { d.s = 0; d.s = Math.max(0, ...(hulu.get(d.dari) || []).map(u => awal(u) + u.m)); } return d.s; }; D.forEach(awal);
    const W = map.getSize(), R = Math.min(2, devicePixelRatio || 1);
    D.forEach(d => { d.p = d.c.map(q => map.latLngToContainerPoint([q[1], q[0]])); d.u = [0]; for (let i = 1; i < d.p.length; i++) d.u.push(d.u[i - 1] + d.p[i].distanceTo(d.p[i - 1])); });
    const TOT = Math.max(...D.map(d => d.s + d.m)), EKOR = Math.max(60, TOT * .13), LAMA = 2600, t0 = performance.now(), terang = A.terang();
    kv = document.createElement('canvas'); kv.className = 'gr-air'; kv.width = W.x * R; kv.height = W.y * R; L.DomUtil.setPosition(kv, map.containerPointToLayerPoint([0, 0])); kv.style.width = W.x + 'px'; kv.style.height = W.y + 'px'; map.getPane('pAir').append(kv); const c = kv.getContext('2d'); c.scale(R, R); c.lineCap = 'round'; c.lineJoin = 'round';
    const potong = (d, a, b) => { const T = d.u[d.u.length - 1]; a *= T; b *= T; let mulai = false; for (let i = 1; i < d.p.length; i++) { const x = d.u[i - 1], y = d.u[i]; if (y <= a || x >= b || y === x) continue; const t = n => { const r = (Math.max(x, Math.min(y, n)) - x) / (y - x); return [d.p[i - 1].x + (d.p[i].x - d.p[i - 1].x) * r, d.p[i - 1].y + (d.p[i].y - d.p[i - 1].y) * r]; }; if (!mulai) { c.moveTo(...t(a)); mulai = true; } c.lineTo(...t(b)); } };
    const langkah = n => {
      const q = Math.min(1, (n - t0) / LAMA), depan = (TOT + EKOR) * q; c.clearRect(0, 0, W.x, W.y); if (q >= 1) { henti(); return; }
      [[1, 7, .28], [.55, 3.5, .75], [.18, 3, 1]].forEach(([e, w, a], i) => { c.beginPath(); D.forEach(d => { const x = (depan - EKOR * e - d.s) / d.m, y = (depan - d.s) / d.m; if (y > 0 && x < 1) potong(d, Math.max(0, x), Math.min(1, y)); }); c.globalAlpha = a * Math.min(1, (1 - q) * 6); c.lineWidth = w; c.strokeStyle = i === 2 ? (terang ? '#0b4fa8' : '#fff') : terang ? '#0ea5e9' : '#5ce1ff'; c.stroke(); });
      raf = requestAnimationFrame(langkah);
    };
    raf = requestAnimationFrame(langkah);
  }
  map.on('movestart zoomstart resize', henti);

  /* ---------- Peta: titik terpilih ---------- */
  /* Pipa: garis putih berjalan searah aliran. Manhole, shaft, dan foto: cincin berdenyut. Hanya selama popupnya terbuka. */
  map.createPane('pSorot').style.zIndex = 640; map.getPane('pSorot').style.pointerEvents = 'none';
  const SV = L.svg({pane: 'pSorot'}); let sorot = null; const padam = () => { if (sorot) { sorot.remove(); sorot = null; } };
  map.on('popupclose', padam); map.on('popupopen', e => {
    padam(); const s = e.popup && e.popup._source; if (!s || tenang()) return;
    if (s.feature && s.getLatLngs) { const o = byId.get(String(s.feature.properties.pipe_id).toLowerCase()), a = o && o.dari && byId.get(o.dari.toLowerCase()); let p = s.getLatLngs().slice(); if (a && map.distance(p[p.length - 1], a.ll) < map.distance(p[0], a.ll)) p.reverse(); sorot = L.polyline(p, {pane: 'pSorot', renderer: SV, interactive: false, className: 'gr-jalan', color: '#fff', weight: 3, opacity: .95}).addTo(map); }
    else if (s.getLatLng) sorot = L.marker(s.getLatLng(), {pane: 'pSorot', interactive: false, keyboard: false, icon: L.divIcon({className: 'gr-cincin', html: '<i></i><i></i>', iconSize: [0, 0]})}).addTo(map);
  });

  /* ---------- Penanda foto: hanya yang baru muncul yang jatuh ke peta ---------- */
  const amati = (el, f, o) => { if (el) new MutationObserver(f).observe(el, o || {childList: true}); }, elem = (M, k) => M.flatMap(m => [...m[k]]).filter(x => x.nodeType === 1);
  const kunci = m => (m.style.transform || '') + (m.alt || '') + (m.getAttribute('aria-label') || '') + m.textContent; let penanda = new Set();
  amati(map.getPane('pFoto'), M => {
    const ada = [...map.getPane('pFoto').querySelectorAll('.leaflet-marker-icon')], baru = elem(M, 'addedNodes').filter(x => x.isConnected && !penanda.has(kunci(x))); penanda = new Set(ada.map(kunci));
    if (!tiba) return; baru.forEach((m, i) => jatuh(m, i));
  });
  map.on('zoomend viewreset', () => { penanda = new Set([...map.getPane('pFoto').querySelectorAll('.leaflet-marker-icon')].map(kunci)); });
  function jatuh(m, i) { const f = m.firstElementChild; if (f) main(f, [{translate: '0 -26px', scale: .3, opacity: 0}, {translate: '0 0', scale: 1.12, opacity: 1, offset: .6}, {translate: '0 0', scale: 1, opacity: 1}], {duration: 480, delay: Math.min(i * 28, 420)}); }

  /* ---------- Panel: angka berhitung, batang tumbuh ---------- */
  const batang = r => [...r.querySelectorAll('.bar>i')], lebar = i => i.style.width || '0%';
  const tumbuh = (i, dari, d) => { const ke = lebar(i); if (ke !== dari) main(i, [{width: dari}, {width: ke}], {duration: 800, delay: d || 0}); };
  const RX = /\d[\d.]*(?:,\d+)?/, nilai = t => { const m = RX.exec(t || ''); return m ? +m[0].replace(/\./g, '').replace(',', '.') : 0; }, hitungan = new WeakMap();
  /* Teks akhir selalu dipasang utuh di ujung animasi, jadi angkanya tidak mungkin berbeda dari hasil hitungan. */
  function hitung(b, dari) {
    const n = b.firstChild; if (!n || n.nodeType !== 3 || tenang()) return; const h0 = hitungan.get(n), akhir = h0 ? h0.akhir : n.data, m = RX.exec(akhir); if (!m || akhir.includes('<')) return; if (h0) cancelAnimationFrame(h0.r);
    const ke = nilai(akhir), ds = (m[0].split(',')[1] || '').length, h = {akhir, r: 0}, t0 = performance.now(); if (dari === ke) return; hitungan.set(n, h);
    const f = t => { const q = Math.min(1, Math.max(0, (t - t0) / 800)), e = 1 - (1 - q) ** 4; if (q >= 1 || !n.isConnected) { n.data = akhir; hitungan.delete(n); return; } n.data = akhir.replace(RX, (dari + (ke - dari) * e).toLocaleString('id-ID', {minimumFractionDigits: ds, maximumFractionDigits: ds})); h.r = requestAnimationFrame(f); };
    h.r = requestAnimationFrame(f);
  }
  const asliT = n => { const h = n && hitungan.get(n); return h ? h.akhir : n ? n.data !== undefined ? n.data : n.textContent : ''; };
  const ANGKA = ['kPipa', 'kRuas', 'kMh', 'aFoto'], DAFTAR = ['prTot', 'prList', 'actList', 'topList'], angkaDi = r => [...r.querySelectorAll('.pr>b')];
  ANGKA.forEach(k => amati($(k), M => { if (tiba) hitung($(k), nilai(asliT(M[0].removedNodes[0]))); }));
  DAFTAR.forEach(k => amati($(k), M => {
    if (!tiba) return; const satu = (a, f) => elem(M, a).flatMap(x => f(x)), lama = satu('removedNodes', batang), baru = satu('addedNodes', batang), sama = lama.length === baru.length;
    baru.forEach((i, n) => tumbuh(i, sama ? lebar(lama[n]) : '0%', sama ? 0 : Math.min(n * 30, 300)));
    const a0 = satu('removedNodes', angkaDi), a1 = satu('addedNodes', angkaDi); if (k === 'prTot') a1.forEach((b, n) => hitung(b, a0.length === a1.length ? nilai(asliT(a0[n].firstChild)) : 0));
  }));
  amati($('kPerk'), M => { if (!tiba) return; const p = r => [...r.children].filter(x => x.classList && x.classList.contains('pkb')).flatMap(x => [...x.children]), l = elem(M, 'removedNodes').filter(x => x.className === 'pkb').flatMap(x => [...x.children]), b = p($('kPerk')); b.forEach((i, n) => main(i, [{flexGrow: l[n] ? l[n].style.flexGrow : 0}, {flexGrow: i.style.flexGrow}], {duration: 700})); });

  /* Kartu panel masuk bergantian; kartu di bawah menyusul saat digulir ke tempatnya. */
  const sudah = new WeakSet();
  function ungkap(sec, i) {
    if (sudah.has(sec)) return; sudah.add(sec); const d = i * 70;
    main(sec, [{opacity: 0, translate: '-22px 0'}, {opacity: 1, translate: '0 0'}], {duration: 560, delay: d}); const h = sec.querySelector('.hic'); if (h) main(h, [{scale: .3, rotate: '-25deg', opacity: 0}, {scale: 1, rotate: '0deg', opacity: 1}], {duration: 520, delay: d + 160, easing: 'cubic-bezier(.3,1.5,.5,1)'});
    batang(sec).forEach((b, n) => tumbuh(b, '0%', d + 200 + Math.min(n * 40, 400))); sec.querySelectorAll('.pkb>i').forEach(x => main(x, [{flexGrow: 0}, {flexGrow: x.style.flexGrow}], {duration: 800, delay: d + 200})); ANGKA.forEach(k => { if (sec.contains($(k))) hitung($(k), 0); }); if (sec.id === 'prSec') sec.querySelectorAll('#prTot .pr>b').forEach(b => hitung(b, 0));
  }
  function pantau() {
    if (tenang() || !window.IntersectionObserver) return; const io = new IntersectionObserver(E => { if (document.body.classList.contains('nop')) return; E.filter(e => e.isIntersecting).forEach((e, i) => { io.unobserve(e.target); ungkap(e.target, i); }); }, {root: $('side')});
    const semua = () => $('side').querySelectorAll('.sec').forEach(s => { if (!sudah.has(s)) { io.unobserve(s); io.observe(s); } }); semua();
    let nop = document.body.classList.contains('nop'); amati(document.body, () => { const n = document.body.classList.contains('nop'); if (n !== nop) { nop = n; if (!n) semua(); } }, {attributes: true, attributeFilter: ['class']});
  }

  /* ---------- Pilihan: latar tombol aktif meluncur ke pilihan baru ---------- */
  const PIL = '.sg,.bmg', terpilih = new WeakMap(), kotak = b => { const r = b.getBoundingClientRect(), p = b.parentElement.getBoundingClientRect(); return {x: r.left - p.left, y: r.top - p.top, w: r.width, h: r.height}; };
  new MutationObserver(M => {
    if (tenang()) return; new Set(M.map(m => m.target.closest && m.target.closest(PIL)).filter(Boolean)).forEach(g => {
      const b = g.querySelector('[aria-pressed=true]'); if (!b || !b.offsetWidth) return; const a = terpilih.get(g), k = kotak(b); terpilih.set(g, {b, k}); if (!a || a.b === b || !baruDisentuh() || !a.b.isConnected) return; const l = kotak(a.b); if (!l.w) return;
      b.animate([{transform: 'translate(' + (l.x - k.x) + 'px,' + (l.y - k.y) + 'px) scale(' + l.w / k.w + ',' + l.h / k.h + ')'}, {transform: 'none'}], {duration: 340, easing: LUNAK, pseudoElement: '::before'});
    });
  }).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['aria-pressed']});

  /* ---------- Strip map, galeri, hasil cari ---------- */
  const tampak = (L0, n) => L0.filter(x => x.getBoundingClientRect().top < innerHeight).slice(0, n);
  amati($('stL'), () => { if (!baruDisentuh() || tenang()) return; tampak([...$('stL').querySelectorAll('.stj,.stz')], 14).forEach((j, i) => { main(j, [{opacity: 0, translate: '0 14px'}, {opacity: 1, translate: '0 0'}], {duration: 420, delay: i * 45}); const s = j.querySelector('svg[role=group]'); if (s) main(s, [{clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0 0 0)'}], {duration: 900, delay: 80 + i * 45, easing: 'cubic-bezier(.3,.7,.2,1)'}); batang(j).forEach(b => tumbuh(b, '0%', 150 + i * 45)); }); });
  ['stK', 'stT'].forEach(k => amati($(k), () => { if (baruDisentuh() && k === 'stT') { batang($(k)).forEach(b => tumbuh(b, '0%', 100)); angkaDi($(k)).forEach(b => hitung(b, 0)); } }));
  amati($('galL'), () => { if (!baruDisentuh() || document.activeElement === $('galC')) return; tampak([...$('galL').querySelectorAll('.gt')], 40).forEach((t, i) => main(t, [{opacity: 0, scale: .9, translate: '0 14px'}, {opacity: 1, scale: 1, translate: '0 0'}], {duration: 420, delay: Math.min(i * 22, 420)})); });
  amati($('cariL'), () => [...$('cariL').querySelectorAll('button')].forEach((b, i) => main(b, [{opacity: 0, translate: '-10px 0'}, {opacity: 1, translate: '0 0'}], {duration: 300, delay: i * 30})));

  /* ---------- Foto membesar dari gambar kecil yang ditekan ---------- */
  amati($('lb'), () => {
    if ($('lb').hidden || tenang() || !asal || !asal.closest) return; const t = asal.closest('.gt,[data-fid]'); if (!t || !t.isConnected) return; const a = t.getBoundingClientRect(), s = $('lbS'), z = s.getBoundingClientRect(); if (!a.width || !z.width) return;
    const k = Math.max(.08, Math.min(a.width / z.width, a.height / z.height)); main(s, [{transform: 'translate(' + (a.left + a.width / 2 - z.left - z.width / 2) + 'px,' + (a.top + a.height / 2 - z.top - z.height / 2) + 'px) scale(' + k + ')', opacity: .3}, {opacity: 1, offset: .35}, {transform: 'none', opacity: 1}], {duration: 460});
  }, {attributes: true, attributeFilter: ['hidden']});

  /* ---------- Tema: warna baru menyebar dari tombolnya ---------- */
  const gantiTema = $('bTema').onclick;
  $('bTema').onclick = () => {
    const s = $('bTema').querySelector('.s'); main(s, [{rotate: '-120deg', scale: .5}, {rotate: '0deg', scale: 1}], {duration: 520});
    if (tenang() || !document.startViewTransition) { gantiTema(); return; }
    const r = $('bTema').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    henti(); const v = document.startViewTransition(gantiTema); v.ready.then(() => document.documentElement.animate({clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)']}, {duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)'})).catch(() => {});
  };

  /* ---------- Pembukaan: setelah halaman kode dilewati ---------- */
  A.tiba.then(() => {
    tiba = true; if (tenang()) return; document.body.classList.add('gr-tiba'); tunda(() => document.body.classList.remove('gr-tiba'), 1500); pantau();
    [...map.getPane('pFoto').querySelectorAll('.leaflet-marker-icon')].forEach((m, i) => jatuh(m, i + 8));
  });
  return {terbang, muat, alir};
};
