// dersler/ klasörünü tarar ve sitenin okuduğu arsiv.js dosyasını üretir.
// Çalıştırmak için: node araclar/arsivle.mjs   (ek kurulum gerekmez)
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname, basename, resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const kok = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
const TURLER = ['kaynaklar', 'quiz', 'vize', 'final', 'odev'];
const dersKlasoru = join(kok, 'dersler');
const uyarilar = [];

const siraliAdlar = yol => readdirSync(yol, { withFileTypes: true })
  .filter(e => !e.name.startsWith('.') && !e.name.startsWith('~$'))
  .sort((a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true, sensitivity: 'base' }));

function gitTarihleri() {
  const tarihler = new Map();
  try {
    const cikti = execFileSync('git', ['-c', 'core.quotepath=false', 'log', '--format=%x01%cs', '--name-only', '-z', '--', 'dersler'],
      { cwd: kok, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
    let tarih = '';
    for (let parca of cikti.split('\0')) {
      parca = parca.replace(/^\n+/, '');
      if (parca.startsWith('\x01')) {
        tarih = parca.slice(1, 11);
        parca = parca.slice(11).replace(/^\n+/, '');
      }
      if (parca && !tarihler.has(parca)) tarihler.set(parca, tarih);
    }
  } catch { /* git yoksa dosya tarihi kullanılır */ }
  return tarihler;
}
const tarihler = gitTarihleri();

const cozumle = s => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, a) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[a])
  .replace(/\s+/g, ' ').trim();

function addanBaslik(ad) {
  const s = ad.normalize('NFC').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
}

function htmlBilgisi(yol) {
  const metin = readFileSync(yol, 'utf8').slice(0, 200_000);
  const baslik = metin.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const meta = metin.match(/<meta\b[^>]*\bname=["']description["'][^>]*>/i)?.[0];
  const aciklama = meta?.match(/\bcontent=(["'])([\s\S]*?)\1/i)?.[2];
  return { baslik: baslik && cozumle(baslik), aciklama: aciklama && cozumle(aciklama) };
}

function kayit(tamYol, goreli, ad, boyut) {
  const uzanti = extname(tamYol).slice(1).toLowerCase();
  const html = uzanti === 'html' || uzanti === 'htm' ? htmlBilgisi(tamYol) : {};
  return {
    yol: goreli,
    baslik: html.baslik || addanBaslik(ad),
    ...(html.aciklama && { aciklama: html.aciklama }),
    uzanti,
    boyut,
    tarih: tarihler.get(goreli) || statSync(tamYol).mtime.toISOString().slice(0, 10),
  };
}

function topla(tamYol, goreli) {
  const liste = [];
  for (const e of siraliAdlar(tamYol)) {
    const alt = join(tamYol, e.name), altGoreli = `${goreli}/${e.name}`;
    if (e.isDirectory()) {
      // İçinde index.html olan klasör, görselleriyle birlikte tek çalışma sayfasıdır.
      if (existsSync(join(alt, 'index.html')))
        liste.push(kayit(join(alt, 'index.html'), `${altGoreli}/index.html`, e.name, statSync(join(alt, 'index.html')).size));
      else liste.push(...topla(alt, altGoreli));
    } else if (e.isFile()) {
      liste.push(kayit(alt, altGoreli, basename(e.name, extname(e.name)), statSync(alt).size));
    }
  }
  return liste;
}

const ayar = JSON.parse(readFileSync(join(kok, 'ayar.json'), 'utf8'));
const universiteler = (ayar.universiteler || []).map(u => u.id);

// ders.json içindeki bağlantılar: https adresi veya depodaki bir dosya (dersler/...)
function baglantiKaydi(b) {
  const drive = /^https:\/\/(drive|docs)\.google\.com\//.test(b.url);
  return { yol: b.url, url: b.url, baslik: b.baslik, ...(b.aciklama && { aciklama: b.aciklama }), uzanti: drive ? 'drive' : 'link' };
}

const dersler = [];
mkdirSync(dersKlasoru, { recursive: true });
for (const e of siraliAdlar(dersKlasoru)) {
  if (!e.isDirectory()) { uyarilar.push(`dersler/${e.name} bir ders klasöründe değil, atlandı`); continue; }
  const yol = join(dersKlasoru, e.name), goreli = `dersler/${e.name}`;
  let bilgi = {};
  const bilgiYolu = join(yol, 'ders.json');
  if (existsSync(bilgiYolu)) {
    try { bilgi = JSON.parse(readFileSync(bilgiYolu, 'utf8').replace(/^\uFEFF/, '')); }
    catch (h) { uyarilar.push(`${goreli}/ders.json okunamadı: ${h.message}`); }
  }
  const dosyalar = {};
  for (const tur of TURLER) {
    const turYolu = join(yol, tur);
    if (!existsSync(turYolu)) { mkdirSync(turYolu); }
    if (!readdirSync(turYolu).length) writeFileSync(join(turYolu, '.gitkeep'), '');
    dosyalar[tur] = topla(turYolu, `${goreli}/${tur}`);
  }
  for (const d of siraliAdlar(yol)) {
    if (d.name === 'ders.json' || TURLER.includes(d.name)) continue;
    // Yanlış yere konan dosya kaybolmasın: kaynaklar altında göster.
    uyarilar.push(`${goreli}/${d.name} bir bölüm klasöründe değil, kaynaklarda gösteriliyor`);
    if (d.isDirectory()) dosyalar.kaynaklar.push(...topla(join(yol, d.name), `${goreli}/${d.name}`));
    else dosyalar.kaynaklar.push(kayit(join(yol, d.name), `${goreli}/${d.name}`, basename(d.name, extname(d.name)), statSync(join(yol, d.name)).size));
  }
  for (const b of Array.isArray(bilgi.baglantilar) ? bilgi.baglantilar : []) {
    const gecerli = b && TURLER.includes(b.tur) && b.baslik && /^(https:\/\/|dersler\/)/.test(b.url);
    if (gecerli) dosyalar[b.tur].push(baglantiKaydi(b));
    else uyarilar.push(`${goreli}/ders.json içinde geçersiz bağlantı: ${JSON.stringify(b)}`);
  }
  if (!universiteler.includes(bilgi.universite)) uyarilar.push(`${goreli}/ders.json içinde üniversite yok, ${universiteler[0]} altında gösteriliyor`);
  const sinavlar = (Array.isArray(bilgi.sinavlar) ? bilgi.sinavlar : [])
    .filter(s => {
      const gecerli = s && TURLER.includes(s.tur) && /^\d{4}-\d{2}-\d{2}$/.test(s.tarih);
      if (!gecerli) uyarilar.push(`${goreli}/ders.json içinde geçersiz sınav: ${JSON.stringify(s)}`);
      return gecerli;
    });
  dersler.push({
    id: e.name,
    universite: universiteler.includes(bilgi.universite) ? bilgi.universite : universiteler[0],
    ad: bilgi.ad || addanBaslik(e.name),
    kod: bilgi.kod || '',
    donem: bilgi.donem || '',
    hoca: bilgi.hoca || '',
    sinavlar, dosyalar,
  });
}

writeFileSync(join(kok, 'arsiv.js'),
  `// Otomatik üretilir, elle değiştirme. Kaynak: araclar/arsivle.mjs\nwindow.ARSIV = ${JSON.stringify({ ...ayar, dersler }, null, 1)};\n`);

const toplam = dersler.reduce((n, d) => n + TURLER.reduce((m, t) => m + d.dosyalar[t].length, 0), 0);
console.log(`${dersler.length} ders, ${toplam} dosya arşivlendi.`);
for (const u of uyarilar) console.log(process.env.GITHUB_ACTIONS ? `::warning::${u}` : `Uyarı: ${u}`);
