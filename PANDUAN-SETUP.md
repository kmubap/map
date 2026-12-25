# Panduan Setup WEBGIS CWIS-05

Web ini meniru arsitektur WEBGIS CWIS-06: **GitHub Pages** (halaman web gratis) + **Google Apps Script** (server foto gratis) + **Google Drive/Sheet** (penyimpanan foto & log). Semua pakai akun Google proyek.

Isi folder:

| File | Fungsi |
|---|---|
| `index.html`, `css/`, `js/app.js` | Halaman web |
| `js/config.js` | **Pengaturan** — URL server foto, judul, nama layer pipa |
| `data/peta.enc.json` | Data peta (pipa, manhole, titik SR rencana) dan URL server foto, **terenkripsi dengan kode akses** |
| `data/peta.tamu.json` | Data yang sama untuk **Masuk Sebagai Tamu** (lihat saja). Kuncinya terbuka, jadi anggap isinya publik |
| `js/gerbang.js` | Halaman kode akses saat web dibuka |
| `tools/enkripsi.mjs` | Alat untuk mengunci ulang data / mengganti kode akses web |
| `img/logo_jo.png` | Logo KMU–Abipraya (header & watermark foto) |
| `apps-script/Code.gs` | Kode server foto (ditempel ke Google Apps Script, **jangan** diunggah ke GitHub) |

---

## Langkah 1 — Pasang server foto (Google Apps Script), ±10 menit

1. Login Google dengan akun proyek (pemilik folder Drive **WEBGIS**) → buka **https://script.google.com** → **Proyek baru**. Beri nama "WEBGIS CWIS-05".
2. Hapus isi `Code.gs` bawaan, lalu tempel seluruh isi file `apps-script/Code.gs`.
3. Kode akses diisi di `const KODE_AKSES = '...';` — kode ini hanya dibagikan ke petugas lapangan, **jangan ditulis di repo publik ini**.
4. Pilih fungsi **setup** di toolbar → klik **Jalankan** → izinkan akses (Drive & Sheets). Bila muncul "Google belum memverifikasi aplikasi ini", klik *Lanjutan → Buka WEBGIS CWIS-05 (tidak aman)* — itu skrip milik Bapak sendiri.
   - Semua data masuk ke folder Drive **WEBGIS**, sudah diatur di `FOLDER_UTAMA`:
     - spreadsheet **"WEBGIS CWIS-05 – Log Foto"** (catatan setiap unggahan: waktu, petugas, titik, jenis pekerjaan, koordinat, link foto);
     - subfolder **"Foto Dokumentasi"**, lalu satu subfolder per bulan (mis. `2026-12`) berisi file JPG ber-watermark.
   - Link folder dan spreadsheet muncul di *Log eksekusi*. Subfolder "Foto Dokumentasi" dibagikan "siapa saja yang punya link – lihat" agar foto bisa tampil di peta; folder WEBGIS lainnya tetap privat.
5. **Terapkan → Deployment baru → (ikon roda) Aplikasi web**:
   - *Jalankan sebagai*: **Saya**
   - *Yang memiliki akses*: **Siapa saja**
   - Klik **Terapkan**, salin **URL aplikasi web** (berakhiran `/exec`).
6. Uji: buka `URL/exec?mode=foto` di browser — harus tampil `[]` (belum ada foto).

> Setiap kali `Code.gs` diubah, lakukan **Terapkan → Kelola deployment → Edit → Versi baru → Terapkan** agar URL yang sama memakai kode terbaru.

### Progress pekerjaan

- Klik garis pipa atau manhole di peta → **Isi progress** → pilih item pekerjaan, periode (dari–sampai), status, dan nama kontributor (wajib) → **Simpan**. Untuk status Sebagian, isi panjang yang dikerjakan **pada periode itu**; kumulatifnya dihitung otomatis. Popup di peta menampilkan kumulatifnya, tombol **Riwayat** menampilkan semua pengisian. Titik GPS pengisi (bila tersedia) dan nama perangkatnya ikut dicatat.
- Kode akses cukup diketik di halaman awal; web mengirimkannya otomatis saat mengunggah foto dan menyimpan progress. `KODE_AKSES` di Code.gs harus sama dengan kode halaman awal.
- Setiap pengisian menambah satu baris di sheet **Progress** pada spreadsheet log foto. Yang berlaku adalah baris paling bawah untuk tiap kode (`P0300` = pemasangan, `P0300/galian` = galian, dst.), kolom `terpasang` = kumulatif, `tambah` = yang dikerjakan pada periode itu. Untuk mengoreksi: pilih **Belum** (kumulatif kembali ke 0, tercatat sebagai koreksi), lalu isi ulang angka yang benar.
- Persentase dihitung dari panjang ruas di rekap jalur pipa per zona, bukan dari volume BOQ.
- Artefak MAP memakai salinan data saat artefak terakhir diperbarui.

## Langkah 2 — Isi pengaturan web

URL server foto dari langkah 1.5 tersimpan terenkripsi di `data/peta.enc.json`. Bila URL berubah, kunci ulang datanya dengan `tools/enkripsi.mjs` atau minta Claude memperbaruinya.

Ganti nama layer pipa di `LAYER_PIPA` (`js/config.js`) sesuai legenda gambar kerja (warna hijau, merah tua, putih, dst. diambil dari KMZ).

## Langkah 3 — Terbitkan di GitHub Pages, ±10 menit

1. Buat akun di **https://github.com** (mis. `cwis05-kmubap`).
2. **New repository** → nama `webgis-cwis05` → **Public** → Create.
3. Klik **uploading an existing file** → seret **isi** folder ini (`index.html`, `css`, `js`, `data`, `img`) — **tanpa** folder `apps-script` dan file `test-lokal.html` → **Commit changes**.
4. **Settings → Pages** → *Source*: **Deploy from a branch** → Branch **main**, folder **/ (root)** → Save.
5. Tunggu 1–2 menit. Web aktif di `https://cwis05-kmubap.github.io/webgis-cwis05/`.

Untuk memperbarui data/peta: ganti file di repository (Add file → Upload files, timpa file lama) — web otomatis ikut berubah.

## Langkah 4 — Pakai di lapangan

- Bagikan link web + kode akses ke petugas. Untuk memasangnya sebagai aplikasi di HP, ketuk ikon HP di bar atas.
- **Tombol kamera (kanan bawah peta)** langsung membuka kamera: koordinat GPS HP diambil saat memotret dan dikunci per foto (tidak ikut berubah bila petugas berpindah sesudahnya), foto diberi watermark (logo, nama jalan, koordinat, titik, hari/tanggal/jam, kegiatan), diperkecil sampai sisi pendeknya 2048 px, lalu dikirim ke Drive.
- **Tombol unggah (kiri bawah peta)** untuk foto yang sudah ada. Lokasinya dipilih: koordinat titik (isi ID) atau koordinat GPS di dalam file foto.
- Klik titik atau jalur pipa di peta → **Unggah foto titik/ruas ini** untuk langsung mengisi ID.
- Foto tanpa ID otomatis menempel ke manhole/SR terdekat dalam radius 25 m.

## Presentasi

- Menu **Presentasi** di bar atas membuka paparan layar penuh: pembuka, lingkup, metode & perkerasan, progress pemasangan, per item, per zona, dokumentasi, foto lapangan (12 terbaru), dan ringkasan. Angkanya selalu mengikuti data terbaru.
- Kendali: panah kiri/kanan atau pointer presentasi, spasi untuk maju, `F` layar penuh, `Esc` keluar. Tombol putar menjalankannya otomatis.
- Durasi tiap slide diatur di **Daftar isi** (5–30 detik). Saat diputar otomatis, waktunya mundur; saat manual, indikatornya menjadi patokan dan berubah kuning bila terlewati.
- **PPTX** dan **PDF** dibuat langsung di browser (`js/ekspor.js`, pustaka di `vendor/`). Teks, bentuk, dan diagram di PPTX bisa diedit; petanya berupa gambar. Tamu mendapat file tanpa foto lapangan.

## Memperbarui data peta dari KMZ/CAD

Data `data/peta.enc.json` dibuat dari *Titik SR Rencana & Realisasi.kmz* (30 Nov 2026). Nama manhole, zona, jenis, metode, dan panjang ruas mengikuti *REKAN_JALUR_PIPA_PERZONA_FIX.xlsx* (25 Des 2026, sheet zona 1–5). Titik shaft (45 titik) dari JALUR_PIPA_CWIS_05.kmz; 8 arrival shaft yang belum ada di gambar diperkirakan dari urutannya dan diberi tanda. Bila gambar kerja berubah, kirim KMZ terbaru ke Claude untuk dikonversi ulang, atau ekspor dari QGIS ke GeoJSON (WGS84 / EPSG:4326) dengan nama file yang sama. Perbarui juga tanggal di `data/meta.json`.

## Urutan memperbarui (artefak MAP dulu, lalu GitHub)

1. Ubah sumber di folder ini, lalu uji.
2. `python3 tools/artefak.py ../artefak` membuat versi artefak; perbarui artefak **MAP** di Claude dengan isinya.
3. Setelah artefak MAP diperbarui, commit dan push ke GitHub.

## Pustaka dan mode offline

- Pustaka peta (Leaflet 1.9.4) dan huruf Geist disimpan di folder `vendor/`, tidak dimuat dari server luar.
- Setelah sekali dibuka, web tetap bisa dibuka saat offline: jaringan pipa, manhole, pencarian, dan strip map. Gambar satelit, foto, progress, dan unggah tetap memerlukan internet.

## Catatan keamanan

- Web dibuka dengan kode akses, atau **Masuk Sebagai Tamu** untuk melihat saja (tanpa unggah dan tanpa download). Karena ada mode tanpa kode, peta, foto, dan nama kontributor dapat dilihat siapa saja yang punya alamat web. Jangan unggah file `.geojson` asli ke sini. Data survei SR (termasuk data pribadi warga) **tidak** dimuat ke web sama sekali — yang tampil hanya titik SR rencana dari gambar kerja.
- Foto dibagikan "siapa saja yang punya link" agar tampil di web. Jangan unggah foto berisi dokumen identitas warga.
- Kode akses mencegah unggahan sembarang orang. Ganti `KODE_AKSES` dan deploy versi baru bila kode bocor.
- Kuota Apps Script akun Gmail biasa cukup untuk ratusan unggahan per hari.
