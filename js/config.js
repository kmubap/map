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

  // Warna garis menurut jenis pipa di rekap jalur pipa per zona.
  LAYER_PIPA: {
    '#43b02a': 'PVC Ø200 mm',
    '#ff8200': 'PVC Ø250 mm',
    '#00c2de': 'HDPE Ø250 mm',
    '#fedd00': 'PVC Ø300 mm',
    '#8e0101': 'RCP Ø400 mm',
    '#0033a0': 'RCP Ø450 mm',
    '#c724b1': 'RCP Ø800 mm'
  },

  WILAYAH: 'Genuk, Kota Semarang', // cadangan terakhir di watermark bila koordinat di luar wilayah yang dikenal
  RADIUS_KAIT_M: 25,            // foto tanpa ID dikaitkan ke manhole/SR terdekat dalam radius ini (meter)
  FOTO_MAKS: 10,                // jumlah foto maksimal per sekali unggah
  FOTO_PENDEK_PX: 2048,         // sisi pendek foto unggahan: tinggi untuk foto landscape, lebar untuk foto portrait
  AKURASI_PERINGATAN_M: 50,     // tampilkan peringatan bila akurasi GPS lebih buruk dari ini
  TZ: 'Asia/Jakarta'
};
