(() => {
'use strict';
const A = window.ARSIV || { baslik: 'Ders defterim', universiteler: [], dersler: [] };
const TURLER = [['kaynaklar', 'Kaynaklar'], ['quiz', 'Quiz'], ['vize', 'Vize'], ['final', 'Final'], ['odev', 'Ödev']];
const TUR_ADI = Object.fromEntries(TURLER);
const UNILER = A.universiteler;
const uniBul = id => UNILER.find(u => u.id === id);
const $ = id => document.getElementById(id);

function h(etiket, ozellik, ...cocuklar) {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v);
  }
  e.append(...cocuklar.flat().filter(c => c != null && c !== false));
  return e;
}

// ---- Bu tarayıcıda saklananlar
const oku = (k, yoksa) => { try { return JSON.parse(localStorage.getItem('arsiv:' + k)) ?? yoksa; } catch { return yoksa; } };
const yaz = (k, v) => { try { localStorage.setItem('arsiv:' + k, JSON.stringify(v)); } catch { /* gizli sekme */ } };
const calisilan = new Set(oku('calisilan', []));

// ---- Veri
const dosyalar = [];
for (const d of A.dersler) for (const [tur] of TURLER) for (const f of d.dosyalar[tur]) dosyalar.push(Object.assign(f, { ders: d, tur }));
const yoldan = new Map(dosyalar.filter(f => !f.url).map(f => [f.yol, f]));

const sade = s => String(s).normalize('NFC').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
for (const f of dosyalar) f.metin = sade([f.baslik, f.aciklama || '', f.yol.split('/').pop(), f.ders.ad, f.ders.kod, f.ders.hoca, f.ders.donem, uniBul(f.ders.universite).kisa, TUR_ADI[f.tur]].join(' '));

const adres = yol => yol.split('/').map(encodeURIComponent).join('/');
const okuAdresi = f => f.url || '#oku/' + adres(f.yol);
const uniAdresi = u => '#uni/' + u.id;
// Bağlantılar yeni sekmede, dosyalar okuyucuda açılır.
const dosyaBagi = (f, ...ic) => h('a', { href: okuAdresi(f), target: f.url && '_blank', rel: f.url && 'noopener' }, ...ic);
const dersAdresi = d => '#ders/' + encodeURIComponent(d.id);
const boyut = b => b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toLocaleString('tr', { maximumFractionDigits: 1 }) + ' MB';
const gunden = s => { const [y, a, g] = s.split('-').map(Number); return new Date(y, a - 1, g); };
const tarih = s => gunden(s).toLocaleDateString('tr', { day: 'numeric', month: 'long', year: 'numeric' });
const kalan = s => { const b = new Date(); return Math.round((gunden(s) - new Date(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5); };
const kalanYazi = n => n === 0 ? 'bugün' : n === 1 ? 'yarın' : n + ' gün kaldı';
const siradaki = d => d.sinavlar.filter(s => kalan(s.tarih) >= 0).sort((a, b) => a.tarih.localeCompare(b.tarih));

const donemPuani = s => {
  const yil = +(String(s).match(/\d{4}/) || [0])[0], t = sade(s);
  return yil * 10 + (t.includes('yaz') ? 3 : t.includes('bahar') ? 2 : t.includes('guz') ? 1 : 0);
};

const github = yol => `https://github.com/${A.depo}/${yol}`;
const yukleAdresi = (d, tur) => github(`upload/${A.dal || 'main'}/dersler/${encodeURIComponent(d.id)}/${tur}`);

// ---- İşaretleme
function isaretle(yol, durum) {
  durum ? calisilan.add(yol) : calisilan.delete(yol);
  yaz('calisilan', [...calisilan]);
}
function isaretDugmesi(f) {
  const b = h('button', { class: 'isaretle', type: 'button', 'aria-pressed': String(calisilan.has(f.yol)), 'aria-label': `${f.baslik}: çalıştım`, title: 'Çalıştım olarak işaretle' },
    h('span', { class: 'tik', 'aria-hidden': 'true' }));
  b.onclick = () => {
    const yeni = !calisilan.has(f.yol);
    isaretle(f.yol, yeni);
    b.setAttribute('aria-pressed', String(yeni));
    b.classList.toggle('yeni', yeni);
  };
  return b;
}

// ---- Parçalar
const dersDosyalari = d => TURLER.flatMap(([t]) => d.dosyalar[t]);
const sinavYazisi = s => `${TUR_ADI[s.tur]} ${tarih(s.tarih)}, ${kalanYazi(kalan(s.tarih))}`;

// Defter kapağı: etiketinde dersin adı, kenarından çıkan ayraçlarda bölümlerin dosya sayısı.
function kapak(d) {
  const hepsi = dersDosyalari(d), biten = hepsi.filter(f => calisilan.has(f.yol)).length, sinav = siradaki(d)[0];
  return h('a', { class: 'defter', href: dersAdresi(d) },
    h('span', { class: 'kapak' },
      h('span', { class: 'etiket' },
        h('strong', {}, d.ad),
        h('span', { class: 'kod' }, d.kod || uniBul(d.universite).kisa))),
    h('span', { class: 'ayraclar' }, TURLER.filter(([t]) => d.dosyalar[t].length).map(([t, ad]) =>
      h('span', { class: 'ayrac ' + t }, ad, h('b', {}, String(d.dosyalar[t].length))))),
    h('span', { class: 'durum' + (sinav ? ' sinav' : '') }, sinav ? sinavYazisi(sinav) : !hepsi.length ? 'Henüz boş' : `${biten} / ${hepsi.length} çalışıldı`));
}

// Eski dönemlerin defterleri rafta yatık durur, yalnız sırtları görünür.
const sirt = d => h('li', {}, h('a', { href: dersAdresi(d) }, h('span', {}, d.kod), h('strong', {}, d.ad),
  dersDosyalari(d).length ? h('i', {}, dersDosyalari(d).length + ' dosya') : null));

const dosyaSatiri = (f, dersiyle) => h('li', { class: 'dosya' },
  isaretDugmesi(f),
  h('div', {}, h('div', { class: 'baslik' }, dosyaBagi(f, f.baslik)),
    dersiyle ? h('p', {}, `${uniBul(f.ders.universite).kisa}, ${f.ders.ad}, ${TUR_ADI[f.tur]}`) : f.aciklama && h('p', {}, f.aciklama)),
  h('div', { class: 'bilgi' }, f.uzanti === 'drive' ? 'Google Drive' : f.url ? 'Bağlantı' : `${f.uzanti.toLocaleUpperCase('en')}, ${tarih(f.tarih)}`));

const geri = u => h('a', { class: 'geri', href: u ? uniAdresi(u) : '#' }, u ? u.kisa + ' defterleri' : 'Tüm defterler');
const sayfa = (u, kenar, ...ic) => h('div', { class: 'yaprakSar' }, h('div', { class: 'yaprak ' + (u ? u.kagit : 'cizgili') }, ...ic), kenar);

// ---- Sayfalar
function uniBolumu(u, tek) {
  const donemler = new Map();
  for (const d of A.dersler.filter(d => d.universite === u.id)) (donemler.get(d.donem) || donemler.set(d.donem, []).get(d.donem)).push(d);
  const sirali = [...donemler].sort((a, b) => donemPuani(b[0]) - donemPuani(a[0]));
  const ilkSinav = d => siradaki(d)[0]?.tarih || '9999';
  const doluMu = d => dersDosyalari(d).length ? 0 : 1;
  for (const [, l] of sirali) l.sort((a, b) => ilkSinav(a).localeCompare(ilkSinav(b)) || doluMu(a) - doluMu(b) || (a.kod || 'Z').localeCompare(b.kod || 'Z', 'tr') || a.ad.localeCompare(b.ad, 'tr'));
  const [simdi, ...eski] = sirali;
  return h('section', { class: 'uni ' + u.id, 'aria-labelledby': 'uni-' + u.id },
    h('div', { class: 'uniUst' },
      h(tek ? 'h1' : 'h2', { id: 'uni-' + u.id }, u.ad),
      h('p', {}, [u.bolum, simdi && simdi[0]].filter(Boolean).join(', '))),
    simdi ? h('div', { class: 'raf' }, simdi[1].map(kapak)) : h('p', {}, 'Bu üniversitede henüz ders yok. “Ders ekle” ile ilk defteri aç.'),
    eski.length > 0 && h('div', { class: 'eskiler' }, eski.map(([donem, l]) => h('div', {}, h('h3', {}, donem || 'Dönemi yazılmamış'), h('ul', { class: 'yigin' }, l.map(sirt))))));
}

function anaSayfa() {
  const son = yoldan.get(oku('son', ''));
  return [
    son && h('p', { class: 'devam' }, h('span', {}, 'Kaldığın yer'), h('a', { href: okuAdresi(son) }, son.baslik), h('small', {}, son.ders.ad)),
    ...UNILER.map(u => uniBolumu(u))].filter(Boolean);
}

function dersSayfasi(d) {
  const u = uniBul(d.universite), git = t => () => document.getElementById('bolum-' + t).scrollIntoView({ block: 'start' });
  const kenar = h('nav', { class: 'kenar', 'aria-label': 'Bölümler' }, TURLER.map(([t, ad]) =>
    h('button', { class: 'ayrac ' + t, type: 'button', onclick: git(t) }, ad, h('b', {}, String(d.dosyalar[t].length)))));
  return [h('div', { class: 'ac ' + u.id }, geri(u), sayfa(u, kenar,
    h('header', {},
      h('h1', {}, d.ad),
      h('p', { class: 'kunye' }, [d.kod, u.ad, d.donem, d.hoca].filter(Boolean).join(', ')),
      siradaki(d).map(s => h('p', { class: 'sinav' }, sinavYazisi(s))),
      A.depo && h('p', {}, h('a', { class: 'kalem', href: github(`edit/${A.dal || 'main'}/dersler/${encodeURIComponent(d.id)}/ders.json`), target: '_blank', rel: 'noopener' }, siradaki(d).length ? 'Ders bilgilerini düzenle' : 'Sınav tarihi ekle'))),
    TURLER.map(([t, ad]) => {
      const l = d.dosyalar[t];
      return h('section', { class: 'bolum ' + t, id: 'bolum-' + t },
        h('div', { class: 'bolumUst' }, h('h2', {}, ad),
          A.depo && h('a', { class: 'kalem', href: yukleAdresi(d, t), target: '_blank', rel: 'noopener', 'aria-label': `${ad} bölümüne dosya ekle` }, 'Dosya ekle')),
        l.length ? h('ul', { class: 'dosyalar' }, l.map(f => dosyaSatiri(f))) : h('p', { class: 'bosluk' }, 'Bu sayfa boş.'));
    })))];
}

function listeSayfasi(baslik, liste, bosYazi, ek) {
  return [h('div', { class: 'ac' }, geri(), sayfa(null, null,
    h('header', {}, h('h1', {}, baslik), h('p', { class: 'kunye' }, liste.length + ' dosya', ...(ek || []))),
    liste.length ? h('ul', { class: 'dosyalar' }, liste.map(f => dosyaSatiri(f, true))) : h('p', { class: 'bosluk' }, bosYazi)))];
}

function aramaSayfasi(q) {
  const kelimeler = sade(q).split(/\s+/).filter(Boolean);
  const uyan = s => kelimeler.every(k => s.includes(k));
  const dersler = A.dersler.filter(d => uyan(sade([d.ad, d.kod, d.hoca].join(' '))));
  const liste = dosyalar.filter(f => uyan(f.metin));
  return listeSayfasi(`“${q}” için sonuçlar`, liste, dersler.length ? 'Bu derste henüz dosya yok.' : 'Eşleşen dosya yok. Daha kısa bir kelimeyle dene.',
    dersler.flatMap(d => [', ', h('a', { href: dersAdresi(d) }, `${d.ad} defterini aç`)]));
}

// ---- Okuyucu
const okuyucu = $('okuyucu');
const kucuk = matchMedia('(max-width:860px),(pointer:coarse)');
let acik = null, geriAdres = '#';
const komsu = n => { const l = acik.ders.dosyalar[acik.tur].filter(f => !f.url); return l[l.indexOf(acik) + n]; };

function okuyucuAc(f) {
  acik = f;
  yaz('son', f.yol);
  const yol = adres(f.yol);
  $('okuBaslik').textContent = f.baslik;
  $('okuDers').textContent = `${f.ders.ad}, ${TUR_ADI[f.tur]}`;
  $('okuIsaret').setAttribute('aria-pressed', String(calisilan.has(f.yol)));
  $('okuIsaret').classList.remove('yeni');
  $('okuOnce').disabled = !komsu(-1);
  $('okuSonra').disabled = !komsu(1);
  $('okuYeni').href = yol;
  const govde = $('okuGovde');
  const baglanti = (yazi, dugme) => h('div', { class: 'indir' }, h('p', {}, yazi), h('a', { class: 'dugme', href: yol, target: '_blank', rel: 'noopener' }, dugme));
  // Telefon tarayıcıları sayfa içinde PDF'nin tamamını göstermez, bu yüzden ayrı açılır.
  if (/^(html?|txt)$/.test(f.uzanti) || (f.uzanti === 'pdf' && !kucuk.matches)) govde.replaceChildren(h('iframe', { src: yol, title: f.baslik }));
  else if (/^(png|jpe?g|gif|webp|svg)$/.test(f.uzanti)) govde.replaceChildren(h('img', { src: yol, alt: f.baslik }));
  else if (f.uzanti === 'pdf') govde.replaceChildren(baglanti(`PDF, ${boyut(f.boyut)}`, "PDF'yi aç"));
  else govde.replaceChildren(baglanti(`${f.uzanti.toLocaleUpperCase('en')} dosyası tarayıcıda gösterilemiyor.`, 'Dosyayı indir'));
  if (!okuyucu.open) okuyucu.showModal();
}
$('okuKapat').onclick = () => okuyucu.close();
okuyucu.addEventListener('close', () => {
  $('okuGovde').replaceChildren();
  acik = null;
  if (location.hash.startsWith('#oku/')) location.hash = geriAdres;
});
$('okuOnce').onclick = () => { location.replace(okuAdresi(komsu(-1))); };
$('okuSonra').onclick = () => { location.replace(okuAdresi(komsu(1))); };
$('okuIsaret').onclick = () => {
  const yeni = !calisilan.has(acik.yol);
  isaretle(acik.yol, yeni);
  $('okuIsaret').setAttribute('aria-pressed', String(yeni));
  $('okuIsaret').classList.toggle('yeni', yeni);
};

// ---- Ders ekleme formu
function dersFormuAc() {
  if (!$('fDonem').value) $('fDonem').value = [...A.dersler].sort((a, b) => donemPuani(b.donem) - donemPuani(a.donem))[0]?.donem || '';
  const u = location.hash.match(/^#uni\/(.+)/)?.[1];
  if (uniBul(u)) $('fUni').value = u;
  $('dersFormu').showModal();
}
$('fUni').append(...UNILER.map(u => h('option', { value: u.id }, u.ad)));
$('dersEkle').onclick = dersFormuAc;
$('fVazgec').onclick = () => $('dersFormu').close();
$('dersFormu').querySelector('form').onsubmit = () => {
  const v = id => $(id).value.trim();
  const klasor = sade([v('fKod') || uniBul(v('fUni')).kisa, v('fAd')].join(' ')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const sinavlar = [['vize', v('fVize')], ['final', v('fFinal')]].filter(s => s[1]).map(([tur, t]) => ({ tur, tarih: t }));
  const icerik = JSON.stringify({ universite: v('fUni'), ad: v('fAd'), kod: v('fKod'), donem: v('fDonem'), hoca: v('fHoca'), sinavlar }, null, 2) + '\n';
  const p = new URLSearchParams({ filename: `dersler/${klasor}/ders.json`, value: icerik });
  h('a', { href: github(`new/${A.dal || 'main'}?${String(p).replace(/\+/g, '%20')}`), target: '_blank', rel: 'noopener' }).click();
};

// ---- Yönlendirme
const coz = s => { try { return decodeURIComponent(s); } catch { return s; } };
function ciz() {
  const adr = location.hash.slice(1), q = $('ara').value.trim();
  if (adr.startsWith('oku/')) {
    const f = yoldan.get(coz(adr.slice(4)));
    if (f) {
      if (!$('icerik').childElementCount) { geriAdres = dersAdresi(f.ders); $('icerik').replaceChildren(...dersSayfasi(f.ders)); }
      return okuyucuAc(f);
    }
  }
  if (okuyucu.open) okuyucu.close();
  geriAdres = '#' + adr;
  let sayfa, baslik = A.baslik;
  const ders = adr.startsWith('ders/') && A.dersler.find(d => d.id === coz(adr.slice(5)));
  const tur = adr.startsWith('tur/') && TUR_ADI[adr.slice(4)] && adr.slice(4);
  const uni = adr.startsWith('uni/') && uniBul(adr.slice(4));
  if (q) sayfa = aramaSayfasi(q);
  else if (ders) { sayfa = dersSayfasi(ders); baslik = `${ders.ad}, ${A.baslik}`; }
  else if (uni) { sayfa = [uniBolumu(uni, true)]; baslik = `${uni.kisa}, ${A.baslik}`; }
  else if (tur) sayfa = listeSayfasi(TUR_ADI[tur], dosyalar.filter(f => f.tur === tur), 'Bu türde henüz dosya yok.');
  else sayfa = anaSayfa();
  document.title = baslik;
  const secili = q || tur ? null : (ders ? ders.universite : uni ? uni.id : '');
  $('uniler').replaceChildren(h('a', { href: '#', 'aria-current': secili === '' && 'page' }, 'Hepsi'), ...UNILER.map(u => h('a', { class: u.id, href: uniAdresi(u), 'aria-current': secili === u.id && 'page', title: u.ad }, u.kisa)));
  $('icerik').replaceChildren(...sayfa);
}
let oncekiGorunum = '';
addEventListener('hashchange', () => {
  const adr = location.hash.slice(1);
  if (adr === 'icerik') return;
  const okuma = adr.startsWith('oku/');
  if (!okuma && adr !== oncekiGorunum) { $('ara').value = ''; }
  ciz();
  if (!okuma) { if (adr !== oncekiGorunum) scrollTo({ top: 0, behavior: 'instant' }); oncekiGorunum = adr; }
});
$('ara').oninput = ciz;
$('ad').onclick = () => { $('ara').value = ''; if (!location.hash) ciz(); };
addEventListener('keydown', e => {
  if (e.key === '/' && !e.target.closest('input,textarea') && !document.querySelector('dialog[open]')) { e.preventDefault(); $('ara').focus(); }
});

// ---- Tema
const koyuMu = () => (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark';
const temaYaz = () => { $('tema').textContent = koyuMu() ? 'Beyaz kâğıt' : 'Kara tahta'; $('tema').setAttribute('aria-label', koyuMu() ? 'Açık temaya geç' : 'Koyu temaya geç'); };
$('tema').onclick = () => {
  const t = koyuMu() ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('arsiv:tema', t); } catch { /* gizli sekme */ }
  temaYaz();
};
temaYaz();
$('ad').textContent = A.baslik;
oncekiGorunum = location.hash.startsWith('#oku/') ? '' : location.hash.slice(1);
ciz();
})();
