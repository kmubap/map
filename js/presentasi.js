/* Presentasi interaktif: peta menjadi panggung, kameranya bergerak mengikuti bagian yang dipaparkan, isinya tersusun dalam kartu.
   Dipanggil dari app.js: window.PRESENTASI(alat) mengembalikan {buka, segar}. Semua angka dihitung dari data yang sama dengan panel dan strip map.
   Ekspor PPTX/PDF ada di js/ekspor.js, dimuat hanya saat tombolnya ditekan. */
window.PRESENTASI = A => {
  'use strict';
  const {L, $, esc, fmt, persen, dTxt, C, ITEM, itDef, prLen, prPipa, prMh, SHJ, mhShaft, PERK, drv, tenang, Lambang} = A;
  const jum = (a, f) => a.reduce((s, x) => s + f(x), 0), rasio = (a, b) => b ? a / b : 0, diam = () => tenang() || document.hidden;
  /* Tanpa gambar satelit di tema terang (versi artefak), garis 'belum' digelapkan supaya terlihat. */
  const polos = () => !C.FOTO_URL && document.documentElement.dataset.tema === 'terang', BELUM = () => polos() ? '#64748b' : '#e2e8f0';
  const HIJAU = '#22c55e', KUNING = '#fbbf24', ABU = '#94a3b8', MTD = {'Open trench': '#4fb3ff', 'Pipe jacking': '#ff9f1c'};
  let P = [], M = [], ZN = [], peta = null, GP, GF, LP = [], LM = [], LS = [], casing, siap = false, putaran = 0;
  let S = [], iS = 0, iL = 0, pilih = {}, auto = false, melukis = false, layarPenuh = false;

  /* ---------- Hitungan ---------- */
  const zMh = (f, z) => (f.properties.zona || []).includes(z), zPp = z => P.filter(f => f.properties.zona === z), zMm = z => M.filter(f => zMh(f, z));
  const hitung = (it, pp, mm) => { const D = itDef(it), a = pp.filter(D[4]), b = mm.filter(D[5]); return {pa: jum(a, f => prPipa(f, it)), pb: jum(a, prLen), ma: jum(b, f => prMh(f, it)), mb: b.length}; };
  const pct = (a, b) => A.prSiap() ? persen(a, b) : '–', ang = (n, d) => A.prSiap() ? fmt(n, d || 0) : '–';
  const zFt = z => A.foto().filter(p => A.fotoZona(p).includes(z)), terbaru = () => A.foto().slice(0, 12);
  function data() { // dipakai tampilan dan ekspor
    const T = jum(P, prLen), D = {T, km: fmt(T / 1000, 2), sh: M.filter(mhShaft), h: hitung('pasang', P, M), F: A.foto()};
    D.jenis = Object.entries(C.LAYER_PIPA).map(([c, n]) => ({c, n, m: jum(P.filter(f => f.properties.layer === c), prLen)})).filter(x => x.m).sort((a, b) => b.m - a.m);
    D.metode = Object.keys(MTD).map(n => ({n, c: MTD[n], m: jum(P.filter(f => f.properties.metode === n), prLen)}));
    D.perk = Object.entries(PERK).map(([n, c]) => ({n, c, m: jum(P.filter(f => f.properties.perk === n), prLen)})).filter(x => x.m).sort((a, b) => b.m - a.m);
    D.shaft = Object.entries(SHJ).map(([k, [n, c]]) => ({k, n, c, j: D.sh.filter(f => mhShaft(f).j === k).length}));
    D.selesai = P.filter(f => prPipa(f, 'pasang') >= prLen(f) - .05).length; D.sebagian = P.filter(f => prPipa(f, 'pasang') > 0).length - D.selesai; D.belum = P.length - D.selesai - D.sebagian;
    D.item = ITEM.map(x => ({k: x[0], n: x[1], h: hitung(x[0], P, M)})); D.jalan = D.item.filter(x => x.h.pa + x.h.ma > 0);
    D.zona = ZN.map(z => { const pp = zPp(z), mm = zMm(z); return {z, pp, mm, h: hitung('pasang', pp, mm), ns: mm.filter(mhShaft).length, nf: zFt(z).length, it: ITEM.slice(1).map(x => { const q = hitung(x[0], pp, mm); return {n: x[1], a: q.pb ? q.pa : q.ma, b: q.pb || q.mb}; }).filter(q => q.b)}; });
    D.maju = D.zona.slice().sort((a, b) => rasio(b.h.pa, b.h.pb) - rasio(a.h.pa, a.h.pb))[0]; D.adaMaju = A.prSiap() && D.maju && D.maju.h.pa > 0;
    D.jf = A.jenisFoto(D.F); D.org = A.orang(); const hr = D.F.map(p => p.day).sort(); D.hr = hr.length ? hr[0] === hr[hr.length - 1] ? 'Diambil ' + dTxt(hr[0]) : dTxt(hr[0]) + ' sampai ' + dTxt(hr[hr.length - 1]) : '';
    D.lain = D.jalan.filter(x => x.k !== 'pasang'); return D;
  }

  /* ---------- Potongan tampilan ---------- */
  const IK = {pipa: 'M3 9h18v6H3zM7 9v6M17 9v6', mh: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', zona: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', maju: 'M4 19V9M10 19V5M16 19v-7M21 19H3', foto: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z', ok: 'M4 12.500l5 5L20 6.500', ruas: 'M5 19L19 5M5 19v-5M5 19h5M19 5v5M19 5h-5', sisa: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.500V12l3 2', orang: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6.500 8-6.500S20 17 20 21', lapis: 'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5'};
  const ik = k => '<svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IK[k] + '"/></svg>';
  /* Angka yang bisa dihitung naik: "29,18", "47,7%" */
  const hit = t => { const m = /^([\d.]+(?:,\d+)?)(.*)$/.exec(t); return m ? '<span data-hit="' + m[1] + '">' + m[1] + '</span>' + m[2] : t; };
  const bar = (r, w) => '<span class="psb"><i style="width:' + Math.min(100, r * 100) + '%' + (w ? ';background:' + w : '') + '"></i></span>';
  const utama = (topik, angka, sat, kalimat, sub, ekstra) => '<section class="kt ku"><p class="tp">' + topik + '</p>' + (angka ? '<p class="ag">' + hit(angka) + (sat ? '<small>' + sat + '</small>' : '') + '</p>' : '') + '<h2>' + kalimat + '</h2>' + (sub ? '<p class="sb">' + sub + '</p>' : '') + (ekstra || '') + '</section>';
  const pipaIsi = r => '<div class="ppb" aria-hidden="true"><i style="width:' + (r ? Math.max(1.5, r * 100) : 0) + '%"></i></div>';
  const kartu = (isi, kls) => '<section class="kt ' + (kls || '') + '">' + isi + '</section>';
  const kpi = (k, n, t, w) => '<section class="kt kk"><span class="ki"' + (w ? ' style="--w:' + w + '"' : '') + '>' + (IK[k] ? ik(k) : k) + '</span><b>' + hit(String(n)) + '</b><span>' + t + '</span></section>';
  const cincin = (a, b, nama, ket, w) => { const K = 2 * Math.PI * 52, r = rasio(a, b); return '<section class="kt psr"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="isi" cx="60" cy="60" r="52" style="stroke:' + w + ';stroke-dasharray:' + Math.max(3, r * K) + ' ' + K + (r ? '' : ';display:none') + '"/></svg><div><b>' + hit(pct(a, b)) + '</b><span>' + nama + '</span></div><p>' + ket + '</p></section>'; };
  const baris = o => '<button type="button" class="psx" data-aksi="' + o.aksi + '" aria-pressed="' + !!o.on + '"><span class="nm">' + (o.w ? '<i style="background:' + o.w + '"></i>' : '') + o.n + '</span><span class="vl">' + o.v + '</span>' + bar(o.r, o.w) + '</button>';
  const langkah = (L0, i) => '<div class="psw" role="group" aria-label="Langkah">' + L0.map((t, k) => '<button type="button" data-aksi="langkah:' + k + '" aria-pressed="' + (k === i) + '">' + t + '</button>').join('') + '</div>';
  const susunan = (kiri, kanan) => '<div class="kl">' + kiri + '</div><div class="kr">' + (kanan || '') + '</div>';
  const kata = t => t.split(' ').map((w, i) => '<span class="kw" style="--k:' + i + '">' + w + '</span>').join(' ');

  /* ---------- Gaya peta ---------- */
  function gayaPipa(o, f) { // {c: warna, op: kepekatan, t: tambahan tebal, ok: selesai/sebagian}
    const p = f.properties; let c, op = 1, t = 0, ok = false;
    if (o.mode === 'jenis') { c = p.layer; if (o.hanya && o.hanya !== p.layer) op = .15; else if (o.hanya) t = 2; }
    else if (o.mode === 'metode') { c = MTD[p.metode] || ABU; if (p.metode === 'Pipe jacking') t = 2.5; if (o.hanya && o.hanya !== p.metode) op = .15; }
    else if (o.mode === 'perk') { c = PERK[p.perk] || ABU; if (o.hanya && o.hanya !== p.perk) op = .15; }
    else if (o.mode === 'netral') { c = BELUM(); op = .5; }
    else { const laku = itDef(o.item)[4](f), m = laku ? prPipa(f, o.item) : 0; ok = m > 0; c = !m ? BELUM() : m >= prLen(f) - .05 ? HIJAU : KUNING; op = !laku ? .12 : m ? 1 : .5; if (m) t = 3; }
    if (o.zona && p.zona !== o.zona) op = Math.min(op, .1); return {c, op, t, ok};
  }
  const mhOk = (o, f) => o.item && itDef(o.item)[5](f) && prMh(f, o.item), tebalZ = z => z >= 17 ? 7 : z >= 15.5 ? 4.5 : 3, radZ = z => z >= 17 ? 6 : z >= 15.5 ? 3 : 1.8;
  function gaya(o) {
    const tb = tebalZ(peta.getZoom()), r = radZ(peta.getZoom());
    LP.forEach(q => { const g = gayaPipa(o, q.f); q.ok = g.ok; q.l.setStyle({color: g.c, weight: tb + g.t, opacity: g.op}); });
    LM.forEach(({f, l}) => { const ok = mhOk(o, f), red = (o.zona && !zMh(f, o.zona)) || (o.hanya && o.mode !== 'prog'); l.setStyle({fillColor: ok ? HIJAU : '#0f1a33', opacity: red ? .1 : ok ? 1 : .8, fillOpacity: red ? .1 : 1}); l.setRadius(ok ? r + 2.5 : r); });
    LS.forEach(({f, l}) => { const ada = o.shaft && !(o.zona && !zMh(f, o.zona)); if (ada) { l.setRadius(r + 5).addTo(GP); l.bringToFront(); } else GP.removeLayer(l); });
    casing.setStyle({opacity: o.zona || o.hanya || o.mode === 'prog' ? .12 : .4, weight: tb + 2});
  }
  let kini = null;
  const pakai = o => { kini = o; gaya(o); $('pzL').innerHTML = (o.leg || []).map(([w, t]) => '<span><i style="background:' + w + '"></i>' + t + '</span>').join(''); $('pzL').hidden = !(o.leg || []).length; };
  function ruang() { // bagian peta yang tertutup kartu
    const m = peta.getSize(), t = $('pzM').getBoundingClientRect(), k = $('pzP').querySelector('.lp:last-child .kl'), n = $('pzP').querySelector('.lp:last-child .kr'), a = k.getBoundingClientRect(), b = n.getBoundingClientRect(), hp = matchMedia('(max-width:820px) and (min-height:501px)').matches;
    if (hp) return S[iS].kls === 'awal' ? {paddingTopLeft: [22, 30], paddingBottomRight: [22, Math.min(t.height * .62, Math.max(20, t.bottom - a.top + 10))]} : {paddingTopLeft: [18, 46], paddingBottomRight: [18, 16]};
    return {paddingTopLeft: [Math.min(m.x * .72, a.right - t.left) + 30, 84], paddingBottomRight: [34, n.children.length ? t.bottom - b.top + 26 : 34]};
  }
  function kamera(b, z) {
    if (!b || !b.isValid()) return; const o = {...ruang(), maxZoom: z || 18};
    if (diam()) peta.fitBounds(b, {...o, animate: false}); else peta.flyToBounds(b, {...o, duration: 1.4, easeLinearity: .2});
  }
  const batas = pp => { const b = L.latLngBounds([]); pp.forEach(f => f.geometry.coordinates.forEach(c => b.extend([c[1], c[0]]))); return b; };
  function pin(L0, aktif) {
    GF.clearLayers(); L0.forEach(p => { if (p !== aktif) L.circleMarker([p.lat, p.lng], {renderer: peta.psR, radius: 7, color: '#fff', weight: 2, fillColor: A.warnaFoto(p), fillOpacity: 1}).bindTooltip(esc(A.titikFoto(p)) + ' · ' + esc(dTxt(p.day))).addTo(GF); });
    if (aktif) L.marker([aktif.lat, aktif.lng], {keyboard: false, interactive: false, icon: L.divIcon({className: '', iconSize: [28, 28], html: '<span class="pzd" style="--w:' + A.warnaFoto(aktif) + '"></span>'})}).addTo(GF);
  }
  /* Garis tergambar berurutan dari barat ke timur: seluruh jaringan di pembuka, ruas yang sudah dikerjakan di bagian progress. */
  function lukis(semua) {
    if (diam()) return; const u = LP.filter(q => semua || q.ok).sort((a, b) => a.x - b.x); if (!u.length) return;
    const n = ++putaran, t0 = performance.now(), W = semua ? 2400 : 1500, tunda = semua ? 0 : 500; melukis = true; u.forEach(q => { q.o0 = q.l.options.opacity; q.l.setStyle({opacity: 0}); });
    if (semua) { LM.forEach(q => q.l.setStyle({opacity: 0, fillOpacity: 0})); casing.setStyle({opacity: 0}); } let k = 0;
    const jalan = () => { if (n !== putaran) return; const s = Math.max(0, Math.min(1, (performance.now() - t0 - tunda) / W)), m = Math.round(u.length * s); for (; k < m; k++) u[k].l.setStyle({opacity: u[k].o0}); if (s < 1) requestAnimationFrame(jalan); else { melukis = false; gaya(kini); } }; requestAnimationFrame(jalan);
  }

  /* ---------- Air mengalir di dalam pipa, dari hulu ke hilir ---------- */
  const air = {k: null, x: null, b: [], raf: 0, a: 0};
  function airSiap() {
    const k = document.createElement('canvas'); k.className = 'pzair'; $('pzM').append(k); air.k = k; air.x = k.getContext('2d');
    const hilir = new Map(P.map((f, i) => [f.properties.dari, i])); air.p = P.map(f => ({ll: f.geometry.coordinates.map(c => L.latLng(c[1], c[0])), m: prLen(f) || 10, ke: hilir.get(f.properties.ke)}));
    air.b = Array.from({length: 260}, () => ({i: Math.floor(Math.random() * P.length), s: Math.random(), v: 26 + Math.random() * 22}));
  }
  function airJalan() {
    cancelAnimationFrame(air.raf); if (diam() || !terbuka()) { if (air.x) air.x.clearRect(0, 0, air.k.width, air.k.height); return; } let t0 = performance.now();
    const titik = (q, s) => { const n = q.ll.length - 1, u = Math.max(0, Math.min(.9999, s)) * n, i = Math.floor(u), a = q.ll[i], b = q.ll[i + 1]; return peta.latLngToContainerPoint([a.lat + (b.lat - a.lat) * (u - i), a.lng + (b.lng - a.lng) * (u - i)]); };
    const f = t => {
      if (!terbuka()) return; air.raf = requestAnimationFrame(f); const dt = Math.min(.05, (t - t0) / 1000); t0 = t; const mau = kini && kini.air && !melukis ? 1 : 0; air.a += (mau - air.a) * Math.min(1, dt * 3); const m = peta.getSize(), dp = Math.min(2, devicePixelRatio || 1), x = air.x;
      if (air.k.width !== Math.round(m.x * dp) || air.k.height !== Math.round(m.y * dp)) { air.k.width = Math.round(m.x * dp); air.k.height = Math.round(m.y * dp); }
      x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, m.x, m.y); if (air.a < .02) return; const z = peta.getZoom(); x.lineCap = 'round'; x.lineWidth = z >= 17 ? 4 : 2.4; x.strokeStyle = 'rgba(214,240,255,' + .95 * air.a + ')'; x.beginPath();
      air.b.forEach(b => { let q = air.p[b.i]; b.s += b.v * dt * (z >= 17 ? .5 : 1) / q.m; if (b.s >= 1) { b.i = q.ke === undefined ? Math.floor(Math.random() * P.length) : q.ke; b.s = 0; q = air.p[b.i]; } const c = titik(q, b.s); if (c.x < -20 || c.y < -20 || c.x > m.x + 20 || c.y > m.y + 20) return; const e = titik(q, Math.max(0, b.s - 13 / q.m)); x.moveTo(e.x, e.y); x.lineTo(c.x, c.y); }); x.stroke();
    }; air.raf = requestAnimationFrame(f);
  }

  /* ---------- Isi tiap bagian ---------- */
  let legProg = [];
  function susun() {
    legProg = [[HIJAU, 'Selesai'], [KUNING, 'Sebagian'], [BELUM(), 'Belum']];
    const D = data(), {T, h, sh} = D, zonaT = ['Semua', ...ZN.map(z => 'Zona ' + z)];
    const ringkasP = 'Pipa ' + ang(h.pa) + ' dari ' + fmt(h.pb) + ' m, manhole ' + ang(h.ma) + ' dari ' + fmt(h.mb) + ' unit.';
    S = [
      {t: 'Pembuka', kls: 'awal', isi: () => susunan('<img class="lgb" src="img/logo_wm.png" alt="KMU–Abipraya JO" width="606" height="265"><h2>' + kata('Progress pekerjaan jaringan pipa air limbah Genuk A') + '</h2><p class="sb">CWIS-05 Semarang · KMU–Abipraya Joint Operation</p><p class="tg">' + dTxt(A.hariIni(), true) + '</p><button type="button" class="btn mulai" data-aksi="maju">Mulai paparan' + '<svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>',
          kpi('pipa', D.km, 'km jaringan pipa', '#4fb3ff') + kpi('mh', fmt(M.length), 'manhole', '#a78bfa') + kpi('zona', ZN.length, 'zona pekerjaan', '#fbbf24') + kpi('maju', pct(h.pa, h.pb), 'pipa terpasang', HIJAU)),
        peta: b => { GF.clearLayers(); pakai({mode: 'jenis', air: true}); kamera(batas(P)); if (b) lukis(true); }},
      {t: 'Lingkup pekerjaan', isi: () => susunan(utama('Lingkup pekerjaan', D.km, 'km', 'pipa air limbah di ' + ZN.length + ' zona pekerjaan', 'Pilih jenis pipa untuk menyorotnya di peta.')
          + kartu('<div class="psxs">' + D.jenis.map(x => baris({n: esc(x.n), w: x.c, r: x.m / D.jenis[0].m, v: fmt(x.m) + ' m', aksi: 'jenis:' + x.c, on: pilih.jenis === x.c})).join('') + '</div>'), kpi('ruas', fmt(P.length), 'ruas pipa', '#4fb3ff') + kpi('mh', fmt(M.length), 'manhole', '#a78bfa') + kpi('lapis', fmt(sh.length), 'titik shaft', '#ff9f1c')),
        peta: () => { GF.clearLayers(); pakai({mode: 'jenis', hanya: pilih.jenis, air: !pilih.jenis}); kamera(batas(pilih.jenis ? P.filter(f => f.properties.layer === pilih.jenis) : P), 17); }},
      {t: 'Metode & perkerasan', n: () => 2, isi: i => { const Q = i ? D.perk : D.metode, a = Q[0]; return susunan(utama(i ? 'Kondisi permukaan' : 'Metode pelaksanaan', persen(a.m, T), '', i ? 'jalur berada di bawah ' + a.n.toLowerCase() : 'jalur dikerjakan dengan open trench', i ? 'Menentukan pekerjaan pengembalian kondisi jalan setelah pipa terpasang.' : 'Pipe jacking ' + persen(D.metode[1].m, T) + ', memakai ' + sh.length + ' titik shaft.')
          + kartu('<div class="psu">' + Q.map(x => '<i style="flex-grow:' + x.m + ';background:' + x.c + '"></i>').join('') + '</div><div class="psxs">' + Q.map(x => baris({n: esc(x.n), w: x.c, r: x.m / T, v: fmt(x.m) + ' m <em>' + persen(x.m, T) + '</em>', aksi: 'hanya:' + x.n, on: pilih.hanya === x.n})).join('') + '</div>') + langkah(['Metode', 'Perkerasan'], i),
          i ? '' : D.shaft.map(x => kpi('<i class="shi ' + x.k + '"></i>', x.j, x.n, x.c)).join('')); },
        peta: (b, i) => { GF.clearLayers(); const g = pilih.hanya, Q = i ? D.perk : D.metode; pakai({mode: i ? 'perk' : 'metode', hanya: g, shaft: !i && g !== 'Open trench', air: !g, leg: Q.map(x => [x.c, x.n])}); kamera(batas(g ? P.filter(f => (i ? f.properties.perk : f.properties.metode) === g) : P), 17); }},
      {t: 'Progress pemasangan', isi: () => susunan(utama('Progress pemasangan', pct(h.pa, h.pb), '', 'pipa sudah terpasang', A.dataSampai(), pipaIsi(rasio(h.pa, h.pb))) + '<div class="dua">' + cincin(h.pa, h.pb, 'Pipa', ang(h.pa) + ' dari ' + fmt(h.pb) + ' m', '#4c9bee') + cincin(h.ma, h.mb, 'Manhole', ang(h.ma) + ' dari ' + fmt(h.mb) + ' unit', HIJAU) + '</div>',
          kpi('ok', ang(D.selesai), 'ruas selesai', HIJAU) + kpi('sisa', ang(D.sebagian), 'ruas sebagian', KUNING) + kpi('ruas', ang(D.belum), 'ruas belum mulai', ABU)),
        peta: b => { GF.clearLayers(); pakai({mode: 'prog', item: 'pasang', leg: legProg}); kamera(batas(P)); if (b) lukis(); }},
      {t: 'Progress per item', isi: () => { const it = pilih.item || 'pasang', q = D.item.find(x => x.k === it), sel = (a, b) => b ? '<span class="sl"><b>' + pct(a, b) + '</b>' + bar(rasio(a, b), HIJAU) + '</span>' : '<span class="sl kosong">–</span>'; return susunan(utama('Progress per item pekerjaan', A.prSiap() ? String(D.jalan.length) : '–', 'dari ' + ITEM.length, D.jalan.length ? 'item pekerjaan sudah berjalan' : 'item pekerjaan yang sudah diisi', 'Pilih item untuk melihat sebarannya di peta.')
          + kartu('<div class="pit2"><div class="hd"><span>Item</span><span>Pipa</span><span>Manhole</span></div>' + D.item.map(x => '<button type="button" data-aksi="item:' + x.k + '" aria-pressed="' + (x.k === it) + '"><span>' + esc(x.n) + '</span>' + sel(x.h.pa, x.h.pb) + sel(x.h.ma, x.h.mb) + '</button>').join('') + '</div>'),
          '<p class="krj">' + esc(q.n) + '</p>' + (q.h.pb ? kpi('pipa', ang(q.h.pa) + ' m', 'pipa dari ' + fmt(q.h.pb) + ' m', '#4fb3ff') : '') + (q.h.mb ? kpi('mh', ang(q.h.ma), 'dari ' + fmt(q.h.mb) + (it === 'shaft' ? ' shaft' : ' manhole'), HIJAU) : '')); },
        peta: b => { GF.clearLayers(); const it = pilih.item || 'pasang'; pakai({mode: 'prog', item: it, shaft: it === 'shaft', leg: legProg}); kamera(batas(P)); if (b) lukis(); }},
      {t: 'Progress per zona', n: () => ZN.length + 1, isi: i => {
          if (!i) return susunan((D.adaMaju ? utama('Progress per zona', pct(D.maju.h.pa, D.maju.h.pb), '', 'Zona ' + D.maju.z + ' paling maju pemasangan pipanya', 'Pilih zona untuk mendekat ke lokasinya.') : utama('Progress per zona', String(ZN.length), 'zona', 'pemasangan pipa belum tercatat', 'Pilih zona untuk mendekat ke lokasinya.'))
            + kartu('<div class="pit2"><div class="hd"><span>Zona</span><span>Pipa</span><span>Manhole</span></div>' + D.zona.map(q => '<button type="button" data-aksi="langkah:' + (ZN.indexOf(q.z) + 1) + '"><span>Zona ' + q.z + ' <em>' + fmt(q.h.pb) + ' m</em></span><span class="sl"><b>' + pct(q.h.pa, q.h.pb) + '</b>' + bar(rasio(q.h.pa, q.h.pb), HIJAU) + '</span><span class="sl"><b>' + pct(q.h.ma, q.h.mb) + '</b>' + bar(rasio(q.h.ma, q.h.mb), HIJAU) + '</span></button>').join('') + '</div><p class="psc">Manhole di batas zona dihitung di kedua zona.</p>') + langkah(zonaT, i));
          const q = D.zona[i - 1]; return susunan(utama('Zona ' + q.z, pct(q.h.pa, q.h.pb), '', 'pipa terpasang, manhole ' + pct(q.h.ma, q.h.mb), ang(q.h.pa) + ' dari ' + fmt(q.h.pb) + ' m pipa, ' + ang(q.h.ma) + ' dari ' + fmt(q.h.mb) + ' manhole.', pipaIsi(rasio(q.h.pa, q.h.pb)))
            + kartu('<h3>Item pekerjaan lainnya</h3><div class="psxs dt">' + q.it.map(x => '<div class="psx"><span class="nm">' + esc(x.n) + '</span><span class="vl">' + pct(x.a, x.b) + '</span>' + bar(rasio(x.a, x.b), HIJAU) + '</div>').join('') + '</div>') + langkah(zonaT, i),
            kpi('ruas', fmt(q.pp.length), 'ruas pipa', '#4fb3ff') + kpi('mh', fmt(q.mm.length), 'manhole', '#a78bfa') + (q.ns ? kpi('lapis', q.ns, 'titik shaft', '#ff9f1c') : '') + (C.FOTO_URL ? kpi('foto', fmt(q.nf), 'foto', '#f472b6') : '')); },
        peta: (b, i) => { const z = i ? ZN[i - 1] : 0; pin(z ? zFt(z) : []); pakai({mode: 'prog', item: 'pasang', zona: z, shaft: !!z, leg: legProg}); kamera(batas(z ? zPp(z) : P), 18); if (b) lukis(); }}
    ];
    if (C.FOTO_URL) S.push(
      {t: 'Dokumentasi', isi: () => { const F = D.F; if (!F.length) return susunan(utama('Dokumentasi lapangan', '', '', A.fotoSt() === 'ok' ? 'Belum ada foto yang diunggah' : A.fotoSt() ? 'Daftar foto belum bisa dimuat' : 'Memuat daftar foto…'));
          return susunan(utama('Dokumentasi lapangan', fmt(F.length), 'foto', 'dari ' + fmt(D.org.length) + ' kontributor', D.hr + '. Pilih jenis pekerjaan untuk menyaring peta.') + '<div class="moz">' + F.slice(0, 4).map((p, k) => '<button type="button" class="kt" data-aksi="foto:' + k + '" aria-label="Buka foto ' + (k + 1) + '"><img src="' + drv(p.id, 400) + '" alt="" referrerpolicy="no-referrer" draggable="false"></button>').join('') + '</div>'
            + kartu('<div class="psxs">' + D.jf.map(x => baris({n: esc(x.n), w: x.c, r: x.k / D.jf[0].k, v: fmt(x.k) + ' foto', aksi: 'jf:' + x.id, on: pilih.jf === x.id})).join('') + '</div>'),
            D.org.slice(0, 3).map(o => '<section class="kt kk org"><span class="av">' + esc(A.inisial(o.n)) + '</span><b>' + esc(o.n) + '</b><span>' + fmt(o.list.length) + ' foto di ' + fmt(o.titik) + ' titik</span></section>').join('')); },
        peta: () => { const F = A.foto().filter(p => !pilih.jf || A.jenisKey(p.j) === pilih.jf); pakai({mode: 'netral'}); pin(F); const b = L.latLngBounds(F.map(p => [p.lat, p.lng])); kamera(F.length && b.isValid() ? b.pad(.4) : batas(P), 17); }},
      {t: 'Foto lapangan', kls: 'foto', n: () => Math.max(1, terbaru().length), isi: i => { const F = terbaru(), p = F[i]; if (!p) return susunan(utama('Foto lapangan', '', '', 'Belum ada foto untuk ditampilkan'));
          return susunan('<section class="kt psf" id="pzF"><span class="no">' + (i + 1) + ' / ' + F.length + '</span></section><section class="kt ku kp"><div><h2>' + esc(p.d || p.j || 'Foto dokumentasi') + '</h2><p class="sb">' + esc([p.d ? p.j : '', A.titikFoto(p)].filter(Boolean).join(' · ')) + '</p></div><p class="sb kn">' + esc(p.n || 'Tanpa nama') + '<br>' + esc(dTxt(p.day) + ', ' + A.jam(p.w)) + '</p></section><div class="pstr" role="group" aria-label="Pilih foto">' + F.map((q, k) => '<button type="button" data-aksi="langkah:' + k + '" aria-label="Foto ' + (k + 1) + ', ' + esc(q.d || q.j || dTxt(q.day)) + '" aria-pressed="' + (k === i) + '"><img src="' + drv(q.id, 200) + '" alt="" referrerpolicy="no-referrer" draggable="false"></button>').join('') + '</div>'); },
        sesudah: (i, w0) => { const p = terbaru()[i], w = w0.querySelector('.psf'); if (!p || !w) return; const k = document.createElement('img'), b = document.createElement('img'); [k, b].forEach(x => { x.referrerPolicy = 'no-referrer'; x.draggable = false; x.alt = ''; }); k.src = drv(p.id, 400); k.className = 'kc'; b.alt = p.d || 'Foto dokumentasi'; b.className = 'bs'; b.onload = () => b.classList.add('ok'); b.src = drv(p.id, 1600); w.prepend(k, b); const a = w0.querySelector('.pstr [aria-pressed=true]'); if (a) a.parentElement.scrollLeft = a.offsetLeft - a.parentElement.clientWidth / 2 + a.offsetWidth / 2; const n = terbaru()[i + 1]; if (n) new Image().src = drv(n.id, 1600); },
        peta: (b, i) => { const F = terbaru(), p = F[i]; pakai({mode: 'netral'}); pin(F, p); if (p) kamera(L.latLng(p.lat, p.lng).toBounds(140), 18); else kamera(batas(P)); }});
    S.push({t: 'Ringkasan', isi: () => { const b = [['lapis', 'Lingkup', D.km + ' km pipa, ' + fmt(M.length) + ' manhole, ' + sh.length + ' shaft'], ['sisa', 'Sisa pekerjaan', ang(h.pb - h.pa) + ' m pipa, ' + ang(h.mb - h.ma) + ' manhole'], ['zona', 'Zona paling maju', D.adaMaju ? 'Zona ' + D.maju.z + ', pipa ' + pct(D.maju.h.pa, D.maju.h.pb) : 'Belum ada pemasangan tercatat'], ['maju', 'Item lain', D.lain.length ? D.lain.length + ' item sudah berjalan' : 'Belum ada progress tercatat']];
        if (C.FOTO_URL && A.fotoSt() === 'ok') b.push(['foto', 'Dokumentasi', D.F.length ? fmt(D.F.length) + ' foto, terakhir ' + dTxt(D.F[0].day) : 'Belum ada foto']);
        return susunan(utama('Ringkasan', pct(h.pa, h.pb), '', 'pemasangan pipa', ringkasP + ' ' + A.dataSampai(), pipaIsi(rasio(h.pa, h.pb))) + '<div class="dua rk">' + b.map(([k, a, c]) => kartu('<span class="ki">' + ik(k) + '</span><div><b>' + a + '</b><p>' + c + '</p></div>', 'kb')).join('') + '</div>',
          '<div class="psa"><button type="button" class="btn pri" data-aksi="strip">Lihat strip map</button>' + (C.FOTO_URL ? '<button type="button" class="btn" data-aksi="galeri">Buka galeri</button>' : '') + '<button type="button" class="btn" data-aksi="ulang">Ulangi paparan</button></div>'); },
      peta: b => { GF.clearLayers(); pakai({mode: 'prog', item: 'pasang', leg: legProg, air: true}); kamera(batas(P)); if (b) lukis(); }});
  }

  /* ---------- Durasi ----------
     Tiap langkah punya durasi yang sama (bisa diatur). Saat diputar otomatis waktunya mundur lalu pindah sendiri; saat manual menjadi patokan bagi pemapar. */
  const DUR = [5, 8, 12, 20, 30]; let dur = DUR.includes(+A.LS('dur')) ? +A.LS('dur') : 8, tMulai = 0, tikT = 0;
  const nL = s => s.n ? s.n() : 1, mnt = d => Math.floor(d / 60) + ':' + String(Math.floor(d % 60)).padStart(2, '0'), total = () => jum(S, nL) * dur;
  function tik() {
    const t = (performance.now() - tMulai) / 1000, r = Math.min(1, t / dur), w = $('pzW'); w.style.setProperty('--r', r); w.classList.toggle('lewat', !auto && t > dur);
    $('pzWt').textContent = auto ? Math.max(0, Math.ceil(dur - t)) + ' dtk' : mnt(t); $('pzWd').textContent = auto ? 'tersisa' : 'dari ' + mnt(dur);
    const s = document.querySelector('#pzS [aria-current] i'); if (s) s.style.width = (iL + (auto ? r : 1)) / nL(S[iS]) * 100 + '%';
    if (auto && t >= dur) maju();
  }
  const waktuMulai = () => { tMulai = performance.now(); clearInterval(tikT); tikT = setInterval(tik, 200); tik(); };

  /* ---------- Kendali ---------- */
  function tampil(arah) {
    const baru = arah !== undefined; putaran++; melukis = false; const s = S[iS]; iL = Math.max(0, Math.min(iL, nL(s) - 1)); const k = $('pzP'), w = $('prs').firstElementChild, i = iL, lp = k.lastElementChild, lama = lp && lp.firstElementChild;
    [...k.children].slice(0, -1).forEach(x => x.remove()); const c = document.createElement('div'); c.className = 'psin'; c.innerHTML = s.isi(i);
    if (lama) { if (baru && !diam()) { lama.classList.add('keluar'); lama.inert = true; lama.style.setProperty('--ar', arah); lama.addEventListener('animationend', e => { if (e.target === lama) lp.remove(); }); setTimeout(() => lp.remove(), 420); } else lp.remove(); }
    w.className = 'psw0 ' + (s.kls || '') + (auto ? ' otomatis' : ''); const bk = document.createElement('div'); bk.className = 'lp ' + (s.kls || ''); bk.append(c); k.append(bk); k.scrollTop = 0; w.style.setProperty('--dr', dur + 's');
    if (baru) { c.classList.add('mx'); c.style.setProperty('--ar', arah || 1); [...c.querySelectorAll('.kl>*,.dua>*,.moz>*,.kr>*')].forEach((e, n) => e.style.setProperty('--i', n)); naik(c); }
    if (s.sesudah) s.sesudah(i, c);
    $('pzS').innerHTML = S.map((q, n) => '<button type="button" data-ke="' + n + '" title="' + q.t + ' · ' + mnt(nL(q) * dur) + '" aria-label="' + (n + 1) + '. ' + q.t + '"' + (n === iS ? ' aria-current="step"' : '') + '><i style="width:' + (n < iS ? 100 : n > iS ? 0 : (iL + (auto ? 0 : 1)) / nL(q) * 100) + '%"></i></button>').join('');
    $('pzC').textContent = (iS + 1) + ' / ' + S.length; $('pzT').textContent = s.t; $('pzB').disabled = !iS && !iL; $('pzJ').disabled = iS === S.length - 1 && iL === nL(s) - 1;
    peta.invalidateSize({pan: false}); s.peta(baru, i); if (baru) waktuMulai();
  }
  /* Angka menghitung naik saat bagian muncul */
  function naik(k) {
    if (diam()) return; k.querySelectorAll('[data-hit]').forEach(e => { const t = e.dataset.hit, ds = (t.split(',')[1] || '').length, v = +t.replace(/\./g, '').replace(',', '.'), t0 = performance.now() + 150; if (v < 1) return; const f = () => { if (!e.isConnected) return; const s = Math.max(0, Math.min(1, (performance.now() - t0) / 1100)); e.textContent = s < 1 ? fmt(v * (1 - (1 - s) ** 4), ds) : t; if (s < 1) requestAnimationFrame(f); }; f(); });
  }
  const bersih = () => { pilih = {}; };
  function maju() { if (iL < nL(S[iS]) - 1) { iL++; pilih.hanya = null; tampil(1); } else if (iS < S.length - 1) { iS++; iL = 0; bersih(); tampil(1); } else stopAuto(); }
  function mundur() { if (iL) { iL--; pilih.hanya = null; tampil(-1); } else if (iS) { iS--; iL = nL(S[iS]) - 1; bersih(); tampil(-1); } }
  function ke(n, l) { const a = n >= iS ? 1 : -1; iS = n; iL = l || 0; bersih(); daftar(false); tampil(a); }
  const autoTanda = () => { $('pzO').setAttribute('aria-pressed', String(auto)); $('pzO').title = auto ? 'Jeda' : 'Putar otomatis'; $('pzO').setAttribute('aria-label', $('pzO').title); $('prs').firstElementChild.classList.toggle('otomatis', auto); };
  function stopAuto() { if (!auto) return; auto = false; autoTanda(); tik(); }
  function daftar(b) {
    const d = $('pzD'); d.hidden = b === undefined ? !d.hidden : !b; $('pzI').setAttribute('aria-expanded', String(!d.hidden)); if (d.hidden) return;
    d.innerHTML = '<div class="dft">' + S.map((q, n) => '<button type="button" data-ke="' + n + '"' + (n === iS ? ' aria-current="step"' : '') + '><span>' + (n + 1) + '</span>' + q.t + '<small>' + mnt(nL(q) * dur) + '</small></button>').join('') + '</div><div class="dfd"><p>Durasi tiap slide <b>total ' + mnt(total()) + '</b></p><div class="sg" role="group" aria-label="Durasi tiap slide">' + DUR.map(x => '<button type="button" data-dur="' + x + '" aria-pressed="' + (x === dur) + '">' + x + ' dtk</button>').join('') + '</div></div>'
      + (C.FOTO_URL ? '<div class="dfe"><button type="button" class="btn" data-eks="pptx">Unduh PPTX</button><button type="button" class="btn" data-eks="pdf">Unduh PDF</button></div>' : '');
  }
  function aksi(a) {
    const n = a.indexOf(':'), k = n < 0 ? a : a.slice(0, n), v = n < 0 ? '' : a.slice(n + 1); if (k !== 'maju') stopAuto();
    const tukar = q => { pilih[q] = pilih[q] === v ? null : v; };
    if (k === 'maju') maju(); else if (k === 'ulang') ke(0); else if (k === 'langkah') { const a0 = +v >= iL ? 1 : -1; iL = +v; pilih.hanya = null; tampil(a0); }
    else if (k === 'foto') ke(S.findIndex(s => s.kls === 'foto'), +v); else if (k === 'strip') { tutup(); A.strip(); } else if (k === 'galeri') { tutup(); A.galeri(); }
    else { if (k === 'item') pilih.item = v; else tukar(k); tampil(); if (k === 'item') lukis(); const f = [...$('pzP').querySelectorAll('.lp:last-child [data-aksi]')].find(e => e.dataset.aksi === a); if (f) f.focus({preventScroll: true}); }
  }
  function bangun() {
    P = A.pipa(); M = A.mh(); ZN = [...new Set(P.map(f => f.properties.zona).filter(Boolean))].sort();
    peta = L.map('pzM', {preferCanvas: true, zoomControl: false, maxZoom: 21, zoomSnap: .25, attributionControl: true}).setView(C.PUSAT, 14); peta.attributionControl.setPrefix(''); A.ubin(peta);
    peta.psR = L.canvas({padding: .4}); GP = L.layerGroup().addTo(peta); GF = L.layerGroup().addTo(peta); const o = {renderer: peta.psR}, ll = f => f.geometry.coordinates.map(c => [c[1], c[0]]);
    casing = L.polyline(P.map(ll), {...o, color: '#fff', weight: 5, opacity: .4, interactive: false}).addTo(GP);
    LP = P.map(f => ({f, x: f.geometry.coordinates[0][0], l: L.polyline(ll(f), {...o, lineCap: 'round'}).bindTooltip(() => (f.properties.dari || '') + ' – ' + (f.properties.ke || '') + '<br>' + esc(f.properties.pipa) + ' · ' + fmt(prLen(f), 1) + ' m<br>Terpasang ' + pct(prPipa(f, 'pasang'), prLen(f)), {sticky: true}).addTo(GP)}));
    LM = M.map(f => ({f, l: L.circleMarker([f.geometry.coordinates[1], f.geometry.coordinates[0]], {...o, radius: 2, color: '#fff', weight: 1.2, fillOpacity: 1}).bindTooltip(f.properties.manhole_id).addTo(GP)}));
    LS = M.filter(mhShaft).map(f => ({f, l: new Lambang([f.geometry.coordinates[1], f.geometry.coordinates[0]], {...o, j: mhShaft(f).j, radius: 6, color: '#111827', weight: 1.5, fillColor: SHJ[mhShaft(f).j][1], fillOpacity: 1}).bindTooltip(f.properties.manhole_id + ' · ' + SHJ[mhShaft(f).j][0])}));
    peta.on('zoomend', () => { if (kini && !melukis) gaya(kini); }); airSiap(); siap = true;
  }
  const terbuka = () => !$('prs').hidden;
  function buka() {
    if (!A.pipa()) return; $('prs').hidden = false; if (!siap) bangun(); susun(); iS = iL = 0; bersih(); auto = false; autoTanda(); daftar(false); $('pzP').innerHTML = '';
    const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen().then(() => { layarPenuh = true; }).catch(() => {}); tampil(1); airJalan(); A.muat();
  }
  function tutup() { if (unduh) return; auto = false; clearInterval(tikT); putaran++; $('prs').hidden = true; cancelAnimationFrame(air.raf); if (layarPenuh && document.fullscreenElement) document.exitFullscreen().catch(() => {}); layarPenuh = false; }
  document.addEventListener('visibilitychange', () => { if (terbuka() && !document.hidden) airJalan(); });

  /* ---------- Ekspor ---------- */
  let unduh = false; const muatJs = u => new Promise((r, x) => { if (document.querySelector('script[data-u="' + u + '"]')) return r(); const s = document.createElement('script'); s.src = u; s.dataset.u = u; s.onload = r; s.onerror = () => { s.remove(); x(new Error('Pustaka ekspor gagal dimuat. Periksa koneksi internet.')); }; document.head.append(s); });
  async function ekspor(jenis) {
    if (unduh) return; stopAuto(); daftar(false); unduh = true; const e = $('pzE'), kabar = (t, r) => { $('pzEt').textContent = t; $('pzEb').style.width = Math.round(r * 100) + '%'; };
    document.querySelectorAll('[data-eks]').forEach(b => { b.disabled = true; }); e.hidden = false; $('pzEh').textContent = 'Membuat file ' + (jenis === 'pdf' ? 'PDF' : 'PowerPoint'); kabar('Menyiapkan…', .02);
    try { await muatJs('js/ekspor.js?v=' + A.versi); await muatJs(jenis === 'pdf' ? 'vendor/jspdf/jspdf.umd.min.js' : 'vendor/pptxgenjs/pptxgen.bundle.js'); if (!A.prSiap()) throw new Error('Data progress belum termuat. Coba lagi sebentar.');
      const nama = await window.EKSPOR({A, L, C, D: data(), P, M, ZN, SHJ, mhShaft, zMh, zPp, zFt, zMm, gayaPipa, mhOk, batas, pct, ang, rasio, terbaru, legProg, HIJAU, KUNING, MTD, IK, kabar}, jenis); A.toast(nama + ' tersimpan di folder Download'); }
    catch (x) { A.toast(x && x.message ? x.message : 'File gagal dibuat. Coba lagi.'); }
    unduh = false; e.hidden = true; document.querySelectorAll('[data-eks]').forEach(b => { b.disabled = false; });
  }

  const penuh = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().then(() => { layarPenuh = true; }).catch(() => {}); };
  $('pzF0').hidden = !document.documentElement.requestFullscreen; $('pzF0').onclick = penuh; document.addEventListener('fullscreenchange', () => { $('pzF0').setAttribute('aria-pressed', String(!!document.fullscreenElement)); });
  $('pzB').onclick = () => { stopAuto(); mundur(); }; $('pzJ').onclick = () => { stopAuto(); maju(); }; $('pzX').onclick = tutup; $('pzI').onclick = () => daftar();
  $('pzO').onclick = () => { if (auto) { stopAuto(); return; } auto = true; autoTanda(); if ($('pzJ').disabled) ke(0); else waktuMulai(); };
  $('prs').addEventListener('click', e => {
    const k = e.target.closest('[data-ke]'), a = e.target.closest('[data-aksi]'), d = e.target.closest('[data-dur]'), x = e.target.closest('[data-eks]');
    if (x) ekspor(x.dataset.eks); else if (d) { dur = +d.dataset.dur; A.LS('dur', dur); daftar(true); waktuMulai(); $('pzD').querySelector('[data-dur="' + dur + '"]').focus(); } else if (k) { stopAuto(); ke(+k.dataset.ke); } else if (a) aksi(a.dataset.aksi); else if (!e.target.closest('#pzI,#pzD')) daftar(false);
  });
  /* Papan ketik dan pointer presentasi (PageUp/PageDown) */
  addEventListener('keydown', e => {
    if (!terbuka() || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
    if (k === 'Escape') { e.preventDefault(); if (!$('pzD').hidden) daftar(false); else tutup(); }
    else if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.target.closest('button'))) { e.preventDefault(); stopAuto(); maju(); } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); stopAuto(); mundur(); }
    else if (k === 'Home') { e.preventDefault(); stopAuto(); ke(0); } else if (k === 'End') { e.preventDefault(); stopAuto(); ke(S.length - 1); } else if (k.toLowerCase() === 'f') penuh(); else return; e.stopPropagation();
  }, true);
  let u = null; $('pzP').addEventListener('pointerdown', e => { u = e.pointerType === 'mouse' || e.target.closest('.pstr,.psw') ? null : {x: e.clientX, y: e.clientY}; });
  $('pzP').addEventListener('touchend', e => { if (!u) return; const t = e.changedTouches[0], dx = t.clientX - u.x, dy = t.clientY - u.y; u = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) { stopAuto(); if (dx < 0) maju(); else mundur(); } }, {passive: true});
  let rT = 0; addEventListener('resize', () => { if (!terbuka()) return; clearTimeout(rT); rT = setTimeout(() => { peta.invalidateSize({pan: false}); S[iS].peta(false, iL); }, 200); });
  /* Data baru masuk saat presentasi terbuka: angka dan warna diperbarui tanpa mengulang animasi */
  const segar = () => { if (!terbuka() || !siap) return; susun(); if (iS === 0 && melukis) return; const n = $('pzP').scrollTop; tampil(); $('pzP').scrollTop = n; };
  $('bPresent').onclick = buka;
  return {buka, segar};
};
