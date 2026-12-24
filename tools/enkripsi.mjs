/* Mengunci data peta dengan kode akses (AES-GCM, kunci PBKDF2-SHA256), sama seperti SCM.
   Kode TIDAK ditulis di sini; diberikan lewat variabel lingkungan.
   Ganti kode : KODE_LAMA=... KODE_BARU=... node tools/enkripsi.mjs
   Buat baru  : KODE_BARU=... SUMBER=folder-geojson FOTO_URL=https://.../exec node tools/enkripsi.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as c } from 'node:crypto';
const { KODE_LAMA, KODE_BARU, SUMBER, FOTO_URL } = process.env, F = 'data/peta.enc.json', ITER = 600000;
const b64 = a => Buffer.from(a).toString('base64'), un = s => new Uint8Array(Buffer.from(s, 'base64'));
async function kunci(kode, salt, iter, u) {
  const km = await c.subtle.importKey('raw', new TextEncoder().encode(kode), 'PBKDF2', false, ['deriveKey']);
  return c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, [u]);
}
if (!KODE_BARU) throw new Error('KODE_BARU belum diisi');
let teks;
if (SUMBER) {
  const d = { foto_url: FOTO_URL || '' };
  for (const n of ['pipa', 'manhole', 'sr_rencana']) d[n] = JSON.parse(readFileSync(`${SUMBER}/${n}.geojson`, 'utf8'));
  teks = new TextEncoder().encode(JSON.stringify(d));
} else {
  const p = JSON.parse(readFileSync(F, 'utf8'));
  teks = await c.subtle.decrypt({ name: 'AES-GCM', iv: un(p.iv) }, await kunci(KODE_LAMA, un(p.salt), p.iter, 'decrypt'), un(p.ct));
}
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const ct = await c.subtle.encrypt({ name: 'AES-GCM', iv }, await kunci(KODE_BARU, salt, ITER, 'encrypt'), teks);
writeFileSync(F, JSON.stringify({ v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) }));
console.log('Selesai:', F);
/* Paket untuk "Masuk Tanpa Kode" (lihat saja). Kuncinya terbuka di js/gerbang.js, jadi isinya bukan rahasia. */
const kt = /TAMU_KUNCI='([^']+)'/.exec(readFileSync('js/gerbang.js', 'utf8'))[1], s2 = c.getRandomValues(new Uint8Array(16)), i2 = c.getRandomValues(new Uint8Array(12));
const c2 = await c.subtle.encrypt({ name: 'AES-GCM', iv: i2 }, await kunci(kt, s2, 1000, 'encrypt'), teks);
writeFileSync('data/peta.tamu.json', JSON.stringify({ v: 1, iter: 1000, salt: b64(s2), iv: b64(i2), ct: b64(c2) }));
console.log('Selesai: data/peta.tamu.json');
