# Membuat versi artefak MAP (claude.ai) dari sumber WEBGIS ini.
# Alur kerja: ubah sumber -> python3 tools/artefak.py <folder hasil> -> perbarui artefak MAP dengan isi folder itu -> baru commit & push ke GitHub.
# Artefak memblokir gambar satelit, foto Drive, GPS, dan pengiriman data; bagian itu diganti tombol menuju web.
import shutil,os,re,sys
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';D=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else S+'../artefak')+'/'
assert not S.startswith(D),'folder hasil tidak boleh memuat folder sumber';shutil.rmtree(D,ignore_errors=True)
for d in('css','js','img','data'): os.makedirs(D+d)
shutil.copytree(S+'vendor',D+'vendor',ignore=shutil.ignore_patterns('LICENSE*','images','pptxgenjs','jspdf'))
for f in('css/style.css','js/app.js','js/presentasi.js','js/gerak.js','js/config.js','js/gerbang.js','js/wilayah.js','img/logo_jo.png','img/logo_wm.png','img/favicon.svg','data/meta.json','data/peta.enc.json','data/peta.tamu.json'): shutil.copy(S+f,D+f)
WEB='https://kmubap.github.io/map/'
s=open(S+'index.html').read()
def r(a,b):
    global s;assert s.count(a)==1,(s.count(a),a[:90]);s=s.replace(a,b)
def rx(p,b):
    global s;s,n=re.subn(p,b,s,flags=re.S);assert n==1,(n,p)
r('<title>WEBGIS Sewerage Genuk A, CWIS-05</title>','<title>MAP</title>\n<meta name="claude:search" content="Peta jaringan pipa air limbah (WebGIS) dengan jalur pipa per diameter, manhole, batas zona, arah aliran, dan titik SR rencana. Dibuka lewat halaman kode dengan animasi pipa. Ada pencarian ID, legenda, ringkasan panjang pipa, ukur jarak, tema gelap dan terang.">')
rx(r'<link rel="icon" href="favicon\.ico[^\n]*\n','<link rel="icon" href="img/favicon.svg" type="image/svg+xml">\n')
rx(r'<link rel="manifest"[^\n]*\n<link rel="apple-touch-icon"[^\n]*\n<meta name="apple-mobile[^\n]*\n','')
s=s.replace('<html lang="id">','<html lang="id" class="artefak">')
r('<div class="fab ka">','<a class="btn pri keweb" href="'+WEB+'" target="_blank" rel="noopener">Satelit &amp; foto: buka WEBGIS<svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16L18 6M10 6h8v8"/></svg></a>\n    <div class="fab ka">')
open(D+'index.html','w').write(s)
s=open(D+'js/app.js').read()
r("ubin: m => tile('World_Imagery').addTo(m)","ubin: () => {}")
r("C.FOTO_URL = d.foto_url || C.FOTO_URL;","C.FOTO_URL = '';")
s,n=re.subn(r"\(\) => \[tile\([^\n]*\]\]","() => []]",s);assert n==4,n
s,n=re.subn(r"\n  \['foto', '[^\n]*","",s);print('layer foto',n)
r("(TAMU ? '' : '<button class=\"btn sm\" data-up=","('' && '<button class=\"btn sm\" data-up=")
r("if ('serviceWorker' in navigator && location.protocol === 'https:')","if (false)")
r("const pipaColor = c => (c === '#ffffff' && BM[bmNow] && BM[bmNow].terang)","const pipaColor = c => (c === '#ffffff' && document.documentElement.dataset.tema === 'terang')")
r("LS('tema', terang ? 'terang' : 'gelap'); };","LS('tema', terang ? 'terang' : 'gelap'); restylePipa(); progPeta(); progRender(); legend(); };")
r("  if (C.FOTO_URL) { loadFoto(); loadProg(); } else { $('bFoto').title = 'Fitur foto belum aktif (FOTO_URL kosong di js/config.js)'; }","  getProg();")
r("function loadProg() {","/* Artefak tidak bisa membaca server, jadi memakai salinan data saat artefak terakhir diperbarui (data/progress.json). */\nfunction getProg() { fetch('data/progress.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).then(j => { RWS = (j && j.riwayat) || []; progTerima(j && j.progress); }).catch(() => progTerima([])); }\nlet RWS = [];\nfunction loadProg() {")
# salinan sheet Progress: {progress: [[kode, kumulatif, tanggal, nama], ...], riwayat: [[kode, kumulatif, dari, sampai, nama, waktu isi], ...]}
PJ=S+'../cwis05-webgis/progress.json'
open(D+'data/progress.json','w').write(open(PJ).read() if os.path.exists(PJ) else '{}')
i=s.index('const ambilRiwayat = ');j=s.index('\n',i);s=s[:i]+"const ambilRiwayat = id => Promise.resolve({L: RWS.filter(r => { const k = String(r[0]).toLowerCase(), d = id.toLowerCase(); return k === d || k.startsWith(d + '/'); })});"+s[j:]
s,n=re.subn(r"\nmap\.attributionControl\.addAttribution[^\n]*","",s);assert n==1
r("(TAMU || !C.FOTO_URL || o.t === 'sr' || o.luar ? '' : '<button class=\"btn sm pri\" data-prog=\"' + esc(o.id) + '\">Isi progress</button>')","(o.t === 'sr' || o.luar ? '' : '<a class=\"btn sm pri\" target=\"_blank\" rel=\"noopener\" href=\""+WEB+"#isi=' + encodeURIComponent(o.id) + '\">Isi progress di WEBGIS</a>')")
r("  if (location.hash === '#unggah') openUp();\n","")
s,n=re.subn(r"  TOUR\[3\]\[1\] = [^\n]*\];\n","",s);assert n==1
i=s.index("const TOUR = [");j=s.index("];",i)
s=s[:i]+'''const TOUR = [
  ['Selamat datang di MAP CWIS-05', 'Peta ini menampilkan jalur pipa, manhole, arah aliran, dan batas zona pekerjaan proyek.'],
  ['Cari & lihat titik', 'Ketik ID manhole (mis. MH-3473) atau ruas pipa (mis. P0329) di kolom cari, lalu Enter. Pakai pilihan zona untuk menampilkan satu zona saja. Klik manhole atau jalur pipa di peta untuk melihat detailnya.'],
  ['Progress pekerjaan', 'Panel ini menampilkan persentase pekerjaan pipa dan manhole menurut item yang dipilih: total, per zona, dan per jenis pipa. Untuk mengisi, klik garis pipa atau manhole, lalu tekan Isi progress di WEBGIS.'],
  ['Presentasi', 'Menu Presentasi menampilkan paparan layar penuh: lingkup pekerjaan, progress total, per item, dan per zona. Peta bergerak mengikuti paparan. Pakai tombol panah untuk berpindah.'],
  ['Satelit dan foto lapangan', 'Gambar satelit, foto dokumentasi, dan unggah foto hanya tersedia di web. Tekan tombol "Satelit & foto: buka WEBGIS" di bawah peta.']
'''+s[j:]
open(D+'js/app.js','w').write(s)
open(D+'css/style.css','a').write("""
/* Versi artefak: gambar satelit, foto Drive, dan unggah diblokir di sini, jadi bagiannya disembunyikan dan diganti tautan ke web */
.artefak :is(.fab,#cGps,#dbar,#bGaleri,#bPasang,#bm,.sec:has(#aFoto),.sec:has(#topList)){display:none!important}
.artefak .sec h3:has(+#bm),.artefak .pzek{display:none}
.keweb{position:absolute;z-index:800;left:50%;transform:translateX(-50%);bottom:24px;height:44px;padding:0 18px;white-space:nowrap;text-decoration:none;box-shadow:0 10px 26px -8px rgb(0 0 0 / .6)}
@media (max-width:820px),(max-height:500px){body:not(.nop) .keweb{display:none}}
@media (max-width:480px){.keweb{bottom:44px}#msr{bottom:100px}}
""")
