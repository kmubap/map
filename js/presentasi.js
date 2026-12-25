/* Presentasi interaktif: peta menjadi panggung, kameranya bergerak mengikuti bagian yang dipaparkan.
   Dipanggil dari app.js: window.PRESENTASI(alat) mengembalikan {buka, segar}. Semua angka dihitung dari data yang sama dengan panel dan strip map. */
window.PRESENTASI = A => {
  'use strict';
  const {L, $, esc, fmt, persen, dTxt, C, ITEM, itDef, prLen, prPipa, prMh, SHJ, mhShaft, PERK, drv, tenang, Lambang} = A;
  const jum = (a, f) => a.reduce((s, x) => s + f(x), 0), rasio = (a, b) => b ? a / b : 0;
  /* Tanpa gambar satelit di tema terang (versi artefak), garis 'belum' digelapkan supaya terlihat. */
  const polos = () => !C.FOTO_URL && document.documentElement.dataset.tema === 'terang', BELUM = () => polos() ? '#64748b' : '#e2e8f0';
  const HIJAU = '#22c55e', KUNING = '#fbbf24', ABU = '#94a3b8', MTD = {'Open trench': '#4fb3ff', 'Pipe jacking': '#ff9f1c'};
  let P = [], M = [], ZN = [], peta = null, GP, GF, LP = [], LM = [], LS = [], casing, siap = false, putaran = 0;
  let S = [], iS = 0, iL = 0, pilih = {}, auto = 0, melukis = false, layarPenuh = false;

  /* ---------- Hitungan ---------- */
  const zMh = (f, z) => (f.properties.zona || []).includes(z), zPp = z => P.filter(f => f.properties.zona === z), zMm = z => M.filter(f => zMh(f, z));
  const hitung = (it, pp, mm) => { const D = itDef(it), a = pp.filter(D[4]), b = mm.filter(D[5]); return {pa: jum(a, f => prPipa(f, it)), pb: jum(a, prLen), ma: jum(b, f => prMh(f, it)), mb: b.length}; };
  const pct = (a, b) => A.prSiap() ? persen(a, b) : '–', ang = (n, d) => A.prSiap() ? fmt(n, d || 0) : '–';
  const zFt = z => A.foto().filter(p => A.fotoZona(p).includes(z));

  /* ---------- Potongan tampilan ---------- */
  const bar = (r, w) => '<span class="psb"><i style="width:' + Math.min(100, r * 100) + '%' + (w ? ';background:' + w : '') + '"></i></span>';
  const kpi = (n, t) => '<div class="psk"><b>' + n + '</b><span>' + t + '</span></div>';
  const cincin = (a, b, nama, ket, w) => { const K = 2 * Math.PI * 52, r = rasio(a, b); return '<div class="psr"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="isi" cx="60" cy="60" r="52" style="stroke:' + w + ';stroke-dasharray:' + Math.max(3, r * K) + ' ' + K + (r ? '' : ';display:none') + '"/></svg><div><b>' + pct(a, b) + '</b><span>' + nama + '</span></div><p>' + ket + '</p></div>'; };
  const baris = (o) => '<button type="button" class="psx" data-aksi="' + o.aksi + '" aria-pressed="' + !!o.on + '"><span class="nm">' + (o.w ? '<i style="background:' + o.w + '"></i>' : '') + o.n + '</span><span class="vl">' + o.v + '</span>' + bar(o.r, o.bw || o.w) + '</button>';

  /* ---------- Gaya peta ---------- */
  function gaya(o) {
    const tebal = peta.getZoom() >= 17 ? 7 : peta.getZoom() >= 15.5 ? 4.5 : 3, D = o.item && itDef(o.item);
    LP.forEach(({f, l}) => {
      const p = f.properties; let c, op = 1, t = tebal, dash = null;
      if (o.mode === 'jenis') { c = p.layer; if (o.hanya && o.hanya !== p.layer) op = .15; else if (o.hanya) t += 2; }
      else if (o.mode === 'metode') { c = MTD[p.metode] || ABU; if (p.metode === 'Pipe jacking') t += 2.5; if (o.hanya && o.hanya !== p.metode) op = .15; }
      else if (o.mode === 'perk') { c = PERK[p.perk] || ABU; if (o.hanya && o.hanya !== p.perk) op = .15; }
      else if (o.mode === 'netral') { c = BELUM(); op = .5; }
      else { const laku = D[4](f), m = laku ? prPipa(f, o.item) : 0, sl = m >= prLen(f) - .05; c = !m ? BELUM() : sl ? HIJAU : KUNING; op = !laku ? .12 : m ? 1 : .5; if (m) t += 3; }
      if (o.zona && p.zona !== o.zona) op = Math.min(op, .1);
      l.setStyle({color: c, weight: t, opacity: op, dashArray: dash});
    });
    const r = peta.getZoom() >= 17 ? 6 : peta.getZoom() >= 15.5 ? 3 : 1.8;
    LM.forEach(({f, l}) => { const D5 = D && D[5](f), ok = D5 && prMh(f, o.item), red = (o.zona && !zMh(f, o.zona)) || (o.hanya && o.mode !== 'prog'); l.setStyle({fillColor: ok ? HIJAU : '#0f1a33', opacity: red ? .1 : ok ? 1 : .8, fillOpacity: red ? .1 : 1}); l.setRadius(ok ? r + 2.5 : r); });
    LS.forEach(({f, l}) => { const ada = o.shaft && !(o.zona && !zMh(f, o.zona)); if (ada) { l.setRadius(r + 5).addTo(GP); l.bringToFront(); } else GP.removeLayer(l); });
    casing.setStyle({opacity: o.zona || o.hanya || o.mode === 'prog' ? .12 : .4, weight: tebal + 2});
  }
  let kini = null;
  const pakai = o => { kini = o; gaya(o); $('pzL').innerHTML = (o.leg || []).map(([w, t]) => '<span><i style="background:' + w + '"></i>' + t + '</span>').join(''); $('pzL').hidden = !(o.leg || []).length; };
  function ruang() { // bagian peta yang tertutup kartu
    const m = peta.getSize(), k = $('pzP').getBoundingClientRect(), pt = $('pzM').getBoundingClientRect(), i = $('pzP').firstElementChild.getBoundingClientRect();
    if (S[iS].kls === 'awal' && k.left <= pt.left && k.right >= pt.right - 2) return {paddingTopLeft: [22, 50], paddingBottomRight: [22, Math.max(20, pt.bottom - i.top - 60)]};
    if (k.top >= pt.bottom - 40) return {paddingTopLeft: [18, 18], paddingBottomRight: [18, 18]};
    return {paddingTopLeft: [Math.min(m.x * .72, k.right - pt.left) + 36, 56], paddingBottomRight: [36, 40]};
  }
  function kamera(b, z) {
    if (!b || !b.isValid()) return; const o = {...ruang(), maxZoom: z || 18};
    if (tenang() || document.hidden) peta.fitBounds(b, {...o, animate: false}); else peta.flyToBounds(b, {...o, duration: 1.3, easeLinearity: .2});
  }
  const batas = pp => { const b = L.latLngBounds([]); pp.forEach(f => f.geometry.coordinates.forEach(c => b.extend([c[1], c[0]]))); return b; };
  function pin(L0, aktif) {
    GF.clearLayers(); L0.forEach(p => { const w = A.warnaFoto(p), on = p === aktif; L.circleMarker([p.lat, p.lng], {renderer: peta.psR, radius: on ? 13 : 7, color: '#fff', weight: on ? 4 : 2, fillColor: w, fillOpacity: 1}).bindTooltip(esc(A.titikFoto(p)) + ' · ' + esc(dTxt(p.day))).addTo(GF); });
  }

  /* ---------- Isi tiap bagian ---------- */
  let legProg = [];
  const kepala = (topik, judul, sub) => '<p class="pst">' + topik + '</p><h2>' + judul + '</h2>' + (sub ? '<p class="pss">' + sub + '</p>' : '');
  const terbaru = () => A.foto().slice(0, 12);
  function susun() {
    legProg = [[HIJAU, 'Selesai'], [KUNING, 'Sebagian'], [BELUM(), 'Belum']];
    const T = jum(P, prLen), km = fmt(T / 1000, 2);
    const jenis = Object.entries(C.LAYER_PIPA).map(([c, n]) => ({c, n, m: jum(P.filter(f => f.properties.layer === c), prLen)})).filter(x => x.m).sort((a, b) => b.m - a.m);
    const metode = Object.keys(MTD).map(n => ({n, c: MTD[n], m: jum(P.filter(f => f.properties.metode === n), prLen)})), perk = Object.entries(PERK).map(([n, c]) => ({n, c, m: jum(P.filter(f => f.properties.perk === n), prLen)})).filter(x => x.m).sort((a, b) => b.m - a.m), sh = M.filter(mhShaft);
    S = [
      {t: 'Pembuka', kls: 'awal', isi: () => '<img src="img/logo_jo.png" alt="KMU–Abipraya JO" width="147" height="64"><h2>Progress pekerjaan jaringan pipa air limbah Genuk A</h2><p class="pss">CWIS-05 Semarang · KMU–Abipraya Joint Operation</p><p class="psd">' + dTxt(A.hariIni(), true) + '</p><button type="button" class="btn pri" data-aksi="maju">Mulai paparan</button>',
        peta: () => { GF.clearLayers(); pakai({mode: 'jenis'}); kamera(batas(P)); gambarJalur(); }},
      {t: 'Lingkup pekerjaan', isi: () => kepala('Lingkup pekerjaan', km + ' km pipa di ' + ZN.length + ' zona pekerjaan', 'Pilih jenis pipa untuk menyorotnya di peta.')
          + '<div class="psg">' + kpi(fmt(P.length), 'ruas pipa') + kpi(fmt(M.length), 'manhole') + kpi(fmt(sh.length), 'titik shaft') + '</div><div class="psxs">' + jenis.map(x => baris({n: esc(x.n), w: x.c, r: x.m / jenis[0].m, v: fmt(x.m) + ' m', aksi: 'jenis:' + x.c, on: pilih.jenis === x.c})).join('') + '</div>',
        peta: () => { GF.clearLayers(); pakai({mode: 'jenis', hanya: pilih.jenis}); kamera(batas(pilih.jenis ? P.filter(f => f.properties.layer === pilih.jenis) : P), 17); }},
      {t: 'Metode & perkerasan', n: () => 2, isi: i => { const D = i ? perk : metode, a = D[0]; return (i ? kepala('Kondisi permukaan', persen(a.m, T) + ' jalur berada di bawah ' + a.n.toLowerCase(), 'Menentukan pekerjaan pengembalian kondisi jalan setelah pipa terpasang.') : kepala('Metode pelaksanaan', 'Open trench ' + persen(metode[0].m, T) + ', pipe jacking ' + persen(metode[1].m, T), 'Pipe jacking memakai ' + sh.length + ' titik shaft.'))
          + '<div class="psu">' + D.map(x => '<i style="flex-grow:' + x.m + ';background:' + x.c + '"></i>').join('') + '</div><div class="psxs">' + D.map(x => baris({n: esc(x.n), w: x.c, r: x.m / T, v: fmt(x.m) + ' m <em>' + persen(x.m, T) + '</em>', aksi: 'hanya:' + x.n, on: pilih.hanya === x.n})).join('') + '</div>'
          + (i ? '' : '<div class="psg">' + Object.entries(SHJ).map(([k, [n]]) => kpi(sh.filter(f => mhShaft(f).j === k).length, '<i class="shi ' + k + '"></i> ' + n)).join('') + '</div>') + langkah(['Metode', 'Perkerasan'], i); },
        peta: i => { GF.clearLayers(); const h = pilih.hanya, D = i ? perk : metode; pakai({mode: i ? 'perk' : 'metode', hanya: h, shaft: !i && h !== 'Open trench', leg: D.map(x => [x.c, x.n])}); kamera(batas(h ? P.filter(f => (i ? f.properties.perk : f.properties.metode) === h) : P), 17); }},
      {t: 'Progress pemasangan', isi: () => { const h = hitung('pasang', P, M), ps = P.filter(f => prPipa(f, 'pasang') >= prLen(f) - .05).length, sb = P.filter(f => prPipa(f, 'pasang') > 0).length - ps; return kepala('Progress pemasangan', ang(h.pa) + ' m pipa dan ' + ang(h.ma) + ' manhole sudah terpasang', A.dataSampai())
          + '<div class="psrs">' + cincin(h.pa, h.pb, 'Pipa', ang(h.pa) + ' dari ' + fmt(h.pb) + ' m', '#4c9bee') + cincin(h.ma, h.mb, 'Manhole', ang(h.ma) + ' dari ' + fmt(h.mb) + ' unit', HIJAU) + '</div><div class="psg">' + kpi(ang(ps), 'ruas selesai') + kpi(ang(sb), 'ruas sebagian') + kpi(ang(P.length - ps - sb), 'ruas belum mulai') + '</div>'; },
        peta: () => { GF.clearLayers(); pakai({mode: 'prog', item: 'pasang', leg: legProg}); kamera(batas(P)); }},
      {t: 'Progress per item', isi: () => { const it = pilih.item || 'pasang', ada = ITEM.filter(x => { const h = hitung(x[0], P, M); return h.pa + h.ma > 0; }); return kepala('Progress per item pekerjaan', !A.prSiap() ? 'Memuat data progress…' : ada.length ? ada.length + ' dari ' + ITEM.length + ' item pekerjaan sudah berjalan' : 'Belum ada item pekerjaan yang diisi', 'Pilih item untuk melihat sebarannya di peta.')
          + '<div class="pit2"><div class="hd"><span>Item</span><span>Pipa</span><span>Manhole</span></div>' + ITEM.map(x => { const h = hitung(x[0], P, M), sel = (a, b) => b ? '<span class="sl"><b>' + pct(a, b) + '</b>' + bar(rasio(a, b), HIJAU) + '</span>' : '<span class="sl kosong">–</span>'; return '<button type="button" data-aksi="item:' + x[0] + '" aria-pressed="' + (x[0] === it) + '"><span>' + esc(x[1]) + '</span>' + sel(h.pa, h.pb) + sel(h.ma, h.mb) + '</button>'; }).join('') + '</div>'; },
        peta: () => { GF.clearLayers(); const it = pilih.item || 'pasang'; pakai({mode: 'prog', item: it, shaft: it === 'shaft', leg: legProg}); kamera(batas(P)); }},
      {t: 'Progress per zona', n: () => ZN.length + 1, isi: i => { const data = ZN.map(z => ({z, h: hitung('pasang', zPp(z), zMm(z))}));
          if (!i) { const maks = data.slice().sort((a, b) => rasio(b.h.pa, b.h.pb) - rasio(a.h.pa, a.h.pb))[0]; return kepala('Progress per zona', A.prSiap() && maks.h.pa ? 'Zona ' + maks.z + ' paling maju, pipa ' + pct(maks.h.pa, maks.h.pb) : 'Pemasangan pipa di ' + ZN.length + ' zona', 'Pilih zona untuk mendekat ke lokasinya.')
            + '<div class="pit2"><div class="hd"><span>Zona</span><span>Pipa</span><span>Manhole</span></div>' + data.map(({z, h}) => '<button type="button" data-aksi="langkah:' + (ZN.indexOf(z) + 1) + '"><span>Zona ' + z + ' <em>' + fmt(h.pb) + ' m</em></span><span class="sl"><b>' + pct(h.pa, h.pb) + '</b>' + bar(rasio(h.pa, h.pb), HIJAU) + '</span><span class="sl"><b>' + pct(h.ma, h.mb) + '</b>' + bar(rasio(h.ma, h.mb), HIJAU) + '</span></button>').join('') + '</div><p class="psc">Manhole di batas zona dihitung di kedua zona.</p>' + langkah(['Semua', ...ZN.map(z => 'Zona ' + z)], i); }
          const z = ZN[i - 1], {h} = data[i - 1], pp = zPp(z), mm = zMm(z), ns = mm.filter(mhShaft).length, nf = zFt(z).length;
          return kepala('Zona ' + z, 'Pipa ' + pct(h.pa, h.pb) + ', manhole ' + pct(h.ma, h.mb), fmt(h.pb) + ' m pipa, ' + fmt(pp.length) + ' ruas, ' + fmt(mm.length) + ' manhole' + (ns ? ', ' + ns + ' shaft' : ''))
            + '<div class="psrs">' + cincin(h.pa, h.pb, 'Pipa', ang(h.pa) + ' dari ' + fmt(h.pb) + ' m', '#4c9bee') + cincin(h.ma, h.mb, 'Manhole', ang(h.ma) + ' dari ' + fmt(h.mb) + ' unit', HIJAU) + '</div><div class="psxs dt">' + ITEM.slice(1).map(x => { const q = hitung(x[0], pp, mm), a = q.pb ? q.pa : q.ma, b = q.pb || q.mb; return b ? '<div class="psx"><span class="nm">' + esc(x[1]) + '</span><span class="vl">' + pct(a, b) + '</span>' + bar(rasio(a, b), HIJAU) + '</div>' : ''; }).join('') + '</div>'
            + (C.FOTO_URL ? '<p class="psc">' + (nf ? fmt(nf) + ' foto dokumentasi di zona ini.' : 'Belum ada foto dokumentasi di zona ini.') + '</p>' : '') + langkah(['Semua', ...ZN.map(z => 'Zona ' + z)], i); },
        peta: i => { const z = i ? ZN[i - 1] : 0; pin(z ? zFt(z) : []); pakai({mode: 'prog', item: 'pasang', zona: z, shaft: !!z, leg: legProg}); kamera(batas(z ? zPp(z) : P), 18); }}
    ];
    if (C.FOTO_URL) S.push(
      {t: 'Dokumentasi', isi: () => { const F = A.foto(), J = A.jenisFoto(F), org = A.orang(), hr = F.map(p => p.day).sort(); if (!F.length) return kepala('Dokumentasi lapangan', A.fotoSt() === 'ok' ? 'Belum ada foto yang diunggah' : A.fotoSt() ? 'Daftar foto belum bisa dimuat' : 'Memuat daftar foto…');
          return kepala('Dokumentasi lapangan', fmt(F.length) + ' foto dari ' + fmt(org.length) + ' kontributor', hr[0] === hr[hr.length - 1] ? 'Diambil ' + dTxt(hr[0]) + '. Pilih jenis pekerjaan untuk menyaring peta.' : dTxt(hr[0]) + ' sampai ' + dTxt(hr[hr.length - 1]) + '. Pilih jenis pekerjaan untuk menyaring peta.')
            + '<div class="psxs">' + J.map(x => baris({n: esc(x.n), w: x.c, r: x.k / J[0].k, v: fmt(x.k) + ' foto', aksi: 'jf:' + x.id, on: pilih.jf === x.id})).join('') + '</div><h3>Kontributor teratas</h3><div class="pso">' + org.slice(0, 3).map(o => '<div><span class="av">' + esc(A.inisial(o.n)) + '</span><span><b>' + esc(o.n) + '</b><small>' + fmt(o.list.length) + ' foto di ' + fmt(o.titik) + ' titik</small></span></div>').join('') + '</div>'; },
        peta: () => { const F = A.foto().filter(p => !pilih.jf || A.jenisKey(p.j) === pilih.jf); pakai({mode: 'netral'}); pin(F); const b = L.latLngBounds(F.map(p => [p.lat, p.lng])); kamera(F.length && b.isValid() ? b.pad(.4) : batas(P), 17); }},
      {t: 'Foto lapangan', kls: 'foto', n: () => Math.max(1, terbaru().length), isi: i => { const F = terbaru(), p = F[i]; if (!p) return kepala('Foto lapangan', 'Belum ada foto untuk ditampilkan');
          return '<div class="psf" id="pzF"></div><div class="psfk"><div><h2>' + esc(p.d || p.j || 'Foto dokumentasi') + '</h2><p class="pss">' + esc([p.d ? p.j : '', A.titikFoto(p)].filter(Boolean).join(' · ')) + '</p><p class="pss">' + esc(dTxt(p.day, true) + ', ' + A.jam(p.w) + ' · ' + (p.n || 'Tanpa nama')) + '</p></div><span class="psn2">' + (i + 1) + ' / ' + F.length + '</span></div><div class="pstr" role="group" aria-label="Pilih foto">' + F.map((q, k) => '<button type="button" data-aksi="langkah:' + k + '" aria-label="Foto ' + (k + 1) + ', ' + esc(q.d || q.j || dTxt(q.day)) + '" aria-pressed="' + (k === i) + '"><img src="' + drv(q.id, 200) + '" alt="" referrerpolicy="no-referrer" draggable="false"></button>').join('') + '</div>'; },
        sesudah: i => { const p = terbaru()[i], w = $('pzF'); if (!p || !w) return; const k = document.createElement('img'), b = document.createElement('img'); [k, b].forEach(x => { x.referrerPolicy = 'no-referrer'; x.draggable = false; x.alt = ''; }); k.src = drv(p.id, 400); k.className = 'kc'; b.alt = p.d || 'Foto dokumentasi'; b.onload = () => b.classList.add('ok'); b.src = drv(p.id, 1600); w.append(k, b); const a = $('pzP').querySelector('.pstr [aria-pressed=true]'); if (a) a.parentElement.scrollLeft = a.offsetLeft - a.parentElement.clientWidth / 2 + a.offsetWidth / 2; const n = terbaru()[i + 1]; if (n) new Image().src = drv(n.id, 1600); },
        peta: i => { const F = terbaru(), p = F[i]; pakai({mode: 'netral'}); pin(F, p); if (p) kamera(L.latLng(p.lat, p.lng).toBounds(140), 18); else kamera(batas(P)); }});
    S.push({t: 'Ringkasan', isi: () => { const h = hitung('pasang', P, M), z = ZN.map(q => ({q, h: hitung('pasang', zPp(q), zMm(q))})).sort((a, b) => rasio(b.h.pa, b.h.pb) - rasio(a.h.pa, a.h.pb))[0], F = A.foto(), lain = ITEM.slice(1).filter(x => { const q = hitung(x[0], P, M); return q.pa + q.ma > 0; });
        const b = [['Lingkup', km + ' km pipa, ' + fmt(M.length) + ' manhole, dan ' + sh.length + ' shaft di ' + ZN.length + ' zona.'], ['Terpasang', 'Pipa ' + ang(h.pa) + ' m (' + pct(h.pa, h.pb) + ') dan manhole ' + ang(h.ma) + ' unit (' + pct(h.ma, h.mb) + ').'], ['Sisa', 'Pipa ' + ang(h.pb - h.pa) + ' m dan manhole ' + ang(h.mb - h.ma) + ' unit.'],
          ['Zona', z.h.pa && A.prSiap() ? 'Zona ' + z.q + ' paling maju dengan pipa ' + pct(z.h.pa, z.h.pb) + '.' : 'Belum ada pemasangan pipa yang tercatat.'], ['Item lain', lain.length ? lain.map(x => esc(x[1])).join(', ') + ' sudah berjalan.' : 'Belum ada progress yang tercatat.']];
        if (C.FOTO_URL && A.fotoSt() === 'ok') b.push(['Foto', F.length ? fmt(F.length) + ' foto, terakhir ' + dTxt(F[0].day) + '.' : 'Belum ada foto dokumentasi.']);
        return kepala('Ringkasan', 'Pemasangan pipa mencapai ' + pct(h.pa, h.pb), A.dataSampai()) + '<dl class="psq">' + b.map(([a, c]) => '<div><dt>' + a + '</dt><dd>' + c + '</dd></div>').join('') + '</dl><div class="psa"><button type="button" class="btn pri" data-aksi="strip">Lihat strip map</button>' + (C.FOTO_URL ? '<button type="button" class="btn" data-aksi="galeri">Buka galeri</button>' : '') + '<button type="button" class="btn" data-aksi="ulang">Ulangi</button></div>'; },
      peta: () => { GF.clearLayers(); pakai({mode: 'prog', item: 'pasang', leg: legProg}); kamera(batas(P)); }});
  }
  const langkah = (L0, i) => '<div class="psw" role="group" aria-label="Langkah">' + L0.map((t, k) => '<button type="button" data-aksi="langkah:' + k + '" aria-pressed="' + (k === i) + '">' + t + '</button>').join('') + '</div>';
  /* Pembuka: jaringan digambar dari barat ke timur */
  function gambarJalur() {
    if (tenang() || document.hidden) return; const n = ++putaran; melukis = true; const u = LP.slice().sort((a, b) => a.x - b.x), t0 = performance.now(); u.forEach(q => q.l.setStyle({opacity: 0})); LM.forEach(q => q.l.setStyle({opacity: 0, fillOpacity: 0})); casing.setStyle({opacity: 0}); let k = 0;
    const jalan = () => { if (n !== putaran || !kini) return; const s = Math.min(1, (performance.now() - t0) / 2200), m = Math.round(u.length * s); for (; k < m; k++) u[k].l.setStyle({opacity: 1}); if (s < 1) requestAnimationFrame(jalan); else { melukis = false; gaya(kini); } }; requestAnimationFrame(jalan);
  }

  /* ---------- Kendali ---------- */
  const nL = s => s.n ? s.n() : 1;
  function tampil(arah) {
    putaran++; melukis = false; const s = S[iS]; iL = Math.max(0, Math.min(iL, nL(s) - 1)); const k = $('pzP'), w = $('prs').firstElementChild, i = iL;
    w.className = 'psw0 ' + (s.kls || ''); k.innerHTML = '<div class="psin">' + s.isi(i) + '</div>'; k.scrollTop = 0; if (arah !== undefined) { const c = k.firstElementChild; c.classList.add('mx'); c.style.setProperty('--ar', arah || 1); [...c.children].forEach((e, n) => e.style.setProperty('--i', n)); naik(k); }
    if (s.sesudah) s.sesudah(i);
    $('pzS').innerHTML = S.map((q, n) => '<button type="button" data-ke="' + n + '" title="' + q.t + '" aria-label="' + (n + 1) + '. ' + q.t + '"' + (n === iS ? ' aria-current="step"' : '') + '><i style="width:' + (n < iS ? 100 : n > iS ? 0 : (iL + 1) / nL(q) * 100) + '%"></i></button>').join('');
    $('pzC').textContent = (iS + 1) + ' / ' + S.length; $('pzT').textContent = s.t; $('pzB').disabled = !iS && !iL; $('pzJ').disabled = iS === S.length - 1 && iL === nL(s) - 1;
    peta.invalidateSize({pan: false}); s.peta(i); jadwal();
  }
  /* Angka besar menghitung naik saat bagian muncul */
  function naik(k) {
    if (tenang() || document.hidden) return; k.querySelectorAll('.psk b').forEach(e => { const t = e.textContent; if (!/^[\d.]+$/.test(t)) return; const v = +t.replace(/\./g, ''), t0 = performance.now(); if (v < 5) return; const f = () => { if (!e.isConnected) return; const s = Math.min(1, (performance.now() - t0) / 800); e.textContent = s < 1 ? fmt(Math.round(v * (1 - (1 - s) ** 3))) : t; if (s < 1) requestAnimationFrame(f); }; f(); });
  }
  const bersih = () => { pilih = {}; };
  function maju() { if (iL < nL(S[iS]) - 1) { iL++; pilih.hanya = null; tampil(1); } else if (iS < S.length - 1) { iS++; iL = 0; bersih(); tampil(1); } else stopAuto(); }
  function mundur() { if (iL) { iL--; pilih.hanya = null; tampil(-1); } else if (iS) { iS--; iL = nL(S[iS]) - 1; bersih(); tampil(-1); } }
  function ke(n) { const a = n > iS ? 1 : -1; iS = n; iL = 0; bersih(); daftar(false); tampil(a); }
  let jT = 0; const jadwal = () => { clearTimeout(jT); if (auto) jT = setTimeout(maju, S[iS].kls === 'foto' ? 6000 : 9000); };
  const autoTanda = () => { $('pzO').setAttribute('aria-pressed', String(!!auto)); $('pzO').title = auto ? 'Jeda' : 'Putar otomatis'; $('pzO').setAttribute('aria-label', $('pzO').title); $('prs').classList.toggle('otomatis', !!auto); };
  function stopAuto() { auto = 0; clearTimeout(jT); autoTanda(); }
  function daftar(b) { const d = $('pzD'); d.hidden = b === undefined ? !d.hidden : !b; $('pzI').setAttribute('aria-expanded', String(!d.hidden)); if (!d.hidden) d.innerHTML = S.map((q, n) => '<button type="button" data-ke="' + n + '"' + (n === iS ? ' aria-current="step"' : '') + '><span>' + (n + 1) + '</span>' + q.t + '</button>').join(''); }
  function aksi(a) {
    const n = a.indexOf(':'), k = n < 0 ? a : a.slice(0, n), v = n < 0 ? '' : a.slice(n + 1); if (k !== 'maju') stopAuto();
    const tukar = q => { pilih[q] = pilih[q] === v ? null : v; };
    if (k === 'maju') maju(); else if (k === 'ulang') ke(0); else if (k === 'langkah') { const a0 = +v > iL ? 1 : -1; iL = +v; pilih.hanya = null; tampil(a0); }
    else if (k === 'strip') { tutup(); A.strip(); } else if (k === 'galeri') { tutup(); A.galeri(); }
    else { if (k === 'item') pilih.item = v; else tukar(k); tampil(); const f = [...$('pzP').querySelectorAll('[data-aksi]')].find(e => e.dataset.aksi === a); if (f) f.focus({preventScroll: true}); }
  }
  function bangun() {
    P = A.pipa(); M = A.mh(); ZN = [...new Set(P.map(f => f.properties.zona).filter(Boolean))].sort();
    peta = L.map('pzM', {preferCanvas: true, zoomControl: false, maxZoom: 21, zoomSnap: .25, attributionControl: true}).setView(C.PUSAT, 14); peta.attributionControl.setPrefix(''); A.ubin(peta);
    peta.psR = L.canvas({padding: .4}); GP = L.layerGroup().addTo(peta); GF = L.layerGroup().addTo(peta); const o = {renderer: peta.psR}, ll = f => f.geometry.coordinates.map(c => [c[1], c[0]]);
    casing = L.polyline(P.map(ll), {...o, color: '#fff', weight: 5, opacity: .4, interactive: false}).addTo(GP);
    LP = P.map(f => ({f, x: f.geometry.coordinates[0][0], l: L.polyline(ll(f), {...o, lineCap: 'round'}).bindTooltip(() => (f.properties.dari || '') + ' – ' + (f.properties.ke || '') + '<br>' + esc(f.properties.pipa) + ' · ' + fmt(prLen(f), 1) + ' m<br>Terpasang ' + pct(prPipa(f, 'pasang'), prLen(f)), {sticky: true}).addTo(GP)}));
    LM = M.map(f => ({f, l: L.circleMarker([f.geometry.coordinates[1], f.geometry.coordinates[0]], {...o, radius: 2, color: '#fff', weight: 1.2, fillOpacity: 1}).bindTooltip(f.properties.manhole_id).addTo(GP)}));
    LS = M.filter(mhShaft).map(f => ({f, l: new Lambang([f.geometry.coordinates[1], f.geometry.coordinates[0]], {...o, j: mhShaft(f).j, radius: 6, color: '#111827', weight: 1.5, fillColor: SHJ[mhShaft(f).j][1], fillOpacity: 1}).bindTooltip(f.properties.manhole_id + ' · ' + SHJ[mhShaft(f).j][0])}));
    peta.on('zoomend', () => { if (kini && !melukis) gaya(kini); }); siap = true;
  }
  const terbuka = () => !$('prs').hidden;
  function buka() {
    if (!A.pipa()) return; $('prs').hidden = false; if (!siap) bangun(); susun(); iS = iL = 0; bersih(); stopAuto(); daftar(false);
    const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen().then(() => { layarPenuh = true; }).catch(() => {}); tampil(1); A.muat();
  }
  function tutup() { stopAuto(); putaran++; $('prs').hidden = true; if (layarPenuh && document.fullscreenElement) document.exitFullscreen().catch(() => {}); layarPenuh = false; }
  const penuh = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().then(() => { layarPenuh = true; }).catch(() => {}); };
  $('pzF0').hidden = !document.documentElement.requestFullscreen; $('pzF0').onclick = penuh; document.addEventListener('fullscreenchange', () => { $('pzF0').setAttribute('aria-pressed', String(!!document.fullscreenElement)); });
  $('pzB').onclick = () => { stopAuto(); mundur(); }; $('pzJ').onclick = () => { stopAuto(); maju(); }; $('pzX').onclick = tutup; $('pzI').onclick = () => daftar(); $('pzO').onclick = () => { if (auto) stopAuto(); else { auto = 1; autoTanda(); if ($('pzJ').disabled) ke(0); else jadwal(); } };
  $('prs').addEventListener('click', e => { const k = e.target.closest('[data-ke]'), a = e.target.closest('[data-aksi]'); if (k) { stopAuto(); ke(+k.dataset.ke); } else if (a) aksi(a.dataset.aksi); else if (!e.target.closest('#pzI')) daftar(false); });
  /* Papan ketik dan pointer presentasi (PageUp/PageDown) */
  addEventListener('keydown', e => {
    if (!terbuka() || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
    if (k === 'Escape') { e.preventDefault(); if (!$('pzD').hidden) daftar(false); else tutup(); }
    else if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.target.closest('button'))) { e.preventDefault(); stopAuto(); maju(); } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); stopAuto(); mundur(); }
    else if (k === 'Home') { e.preventDefault(); ke(0); } else if (k === 'End') { e.preventDefault(); ke(S.length - 1); } else if (k.toLowerCase() === 'f') penuh(); else return; e.stopPropagation();
  }, true);
  let u = null; $('pzP').addEventListener('pointerdown', e => { u = e.pointerType === 'mouse' || e.target.closest('.pstr,.psw') ? null : {x: e.clientX, y: e.clientY}; });
  $('pzP').addEventListener('touchend', e => { if (!u) return; const t = e.changedTouches[0], dx = t.clientX - u.x, dy = t.clientY - u.y; u = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) { stopAuto(); if (dx < 0) maju(); else mundur(); } }, {passive: true});
  let rT = 0; addEventListener('resize', () => { if (!terbuka()) return; clearTimeout(rT); rT = setTimeout(() => { peta.invalidateSize({pan: false}); S[iS].peta(iL); }, 200); });
  /* Data baru masuk saat presentasi terbuka: angka dan warna diperbarui tanpa mengulang animasi */
  const segar = () => { if (terbuka() && siap) { susun(); const n = $('pzP').scrollTop; if (iS === 0) return; tampil(); $('pzP').scrollTop = n; } };
  $('bPresent').onclick = buka;
  return {buka, segar};
};
