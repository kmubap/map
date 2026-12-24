/* =========================================================
   PENGATURAN WEBGIS CWIS-05  —  ubah bagian ini saja
   ========================================================= */
window.CFG = {
  // Alamat server foto (Apps Script). Dikosongkan karena alamatnya tersimpan terenkripsi di data/peta.enc.json.
  FOTO_URL: '',

  JUDUL: 'WEBGIS Sewerage Genuk A, CWIS-05',
  JUDUL_SINGKAT: 'WEBGIS CWIS-05',   // judul di layar HP
  SUBJUDUL: 'KMU–Abipraya JO · Gebangsari, Genuksari, Bangetayu Kulon',
  PUSAT: [-6.9655, 110.4720],   // titik tengah peta awal [lat, lng]
  ZOOM: 15.5,
  BASEMAP: 'esri_label',             // peta dasar awal: esri, esri_label, esri_street, esri_topo

  // Nama tiap layer pipa menurut warna di gambar CAD/KMZ. Ganti teksnya sesuai legenda gambar kerja.
  LAYER_PIPA: {
    '#2ab02a': 'Pipa layer hijau',
    '#8e0101': 'Pipa layer merah tua',
    '#ffffff': 'Pipa layer putih',
    '#c724b1': 'Pipa layer ungu',
    '#fedd00': 'Pipa layer kuning',
    '#ff8200': 'Pipa layer oranye',
    '#0033a0': 'Pipa layer biru',
    '#767676': 'Pipa layer abu-abu'
  },

  WILAYAH: 'Genuk, Kota Semarang', // nama wilayah di watermark foto
  RADIUS_KAIT_M: 25,            // foto tanpa ID dikaitkan ke manhole/SR terdekat dalam radius ini (meter)
  FOTO_MAKS: 10,                // jumlah foto maksimal per sekali unggah
  FOTO_SISI_PX: 1600,           // foto diperkecil sampai sisi terpanjang segini sebelum diunggah
  AKURASI_PERINGATAN_M: 50,     // tampilkan peringatan bila akurasi GPS lebih buruk dari ini
  TZ: 'Asia/Jakarta'
};
