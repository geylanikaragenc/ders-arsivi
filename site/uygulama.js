(() => {
'use strict';
const A = window.ARSIV || { baslik: 'Ders arşivi', dersler: [] };
const TURLER = [['kaynaklar', 'Kaynaklar'], ['quiz', 'Quiz'], ['vize', 'Vize'], ['final', 'Final'], ['odev', 'Ödev']];
const TUR_ADI = Object.fromEntries(TURLER);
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
const yoldan = new Map(dosyalar.map(f => [f.yol, f]));

const sade = s => String(s).normalize('NFC').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
for (const f of dosyalar) f.metin = sade([f.baslik, f.aciklama || '', f.yol.split('/').pop(), f.ders.ad, f.ders.kod, f.ders.hoca, f.ders.donem, TUR_ADI[f.tur]].join(' '));

const adres = yol => yol.split('/').map(encodeURIComponent).join('/');
const okuAdresi = f => '#oku/' + adres(f.yol);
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
    h('span', { class: 'balon', 'aria-hidden': 'true' }));
  b.onclick = () => {
    const yeni = !calisilan.has(f.yol);
    isaretle(f.yol, yeni);
    b.setAttribute('aria-pressed', String(yeni));
    b.classList.toggle('yeni', yeni);
  };
  return b;
}

// ---- Parçalar
const balon = (f, i) => h('a', {
  class: 'balon' + (calisilan.has(f.yol) ? ' dolu' : ''), href: okuAdresi(f), title: f.baslik,
  'aria-label': f.baslik + (calisilan.has(f.yol) ? ' (çalışıldı)' : ''),
}, String(i + 1));

function sinavYazisi(d) {
  const s = siradaki(d)[0];
  return s && h('p', { class: 'sinav' }, `${TUR_ADI[s.tur]} ${tarih(s.tarih)}, ${kalanYazi(kalan(s.tarih))}`);
}

const dersSatiri = d => h('article', { class: 'ders' },
  h('div', { class: 'kimlik' },
    h('h3', {}, h('a', { href: dersAdresi(d) }, d.ad)),
    (d.kod || d.hoca) && h('p', {}, [d.kod, d.hoca].filter(Boolean).join(', ')),
    sinavYazisi(d)),
  TURLER.map(([tur, ad]) => {
    const l = d.dosyalar[tur];
    return h('div', { class: 'hucre' + (l.length ? '' : ' yok') }, h('span', { class: 'etiket' }, ad), h('div', { class: 'grup' }, l.map(balon)));
  }));

const dosyaSatiri = (f, dersiyle) => h('li', { class: 'dosya' },
  isaretDugmesi(f),
  h('div', {}, h('a', { href: okuAdresi(f) }, f.baslik),
    dersiyle ? h('p', {}, `${f.ders.ad}, ${TUR_ADI[f.tur]}`) : f.aciklama && h('p', {}, f.aciklama)),
  h('div', { class: 'bilgi' }, `${f.uzanti.toLocaleUpperCase('en')}, ${boyut(f.boyut)}`, h('br'), tarih(f.tarih)));

const geri = () => h('a', { class: 'geri', href: '#' }, 'Tüm dersler');

// ---- Sayfalar
function anaSayfa() {
  if (!A.dersler.length) return [h('section', { class: 'bos' },
    h('h1', {}, 'Arşive ilk dersini ekle'),
    h('p', {}, 'Her dersin kaynakları, quiz, vize, final ve ödev dosyaları burada tek satırda toplanır. Bir ders eklediğinde klasörleri kendiliğinden açılır.'),
    h('button', { class: 'dugme', type: 'button', onclick: dersFormuAc }, 'Ders ekle'),
    h('div', { class: 'form', 'aria-hidden': 'true' },
      h('div', { class: 'sutunlar' }, h('span', {}), TURLER.map(([, ad]) => h('span', {}, ad))),
      [[3, 2, 2, 1, 1], [2, 1, 3, 2, 1], [3, 1, 1, 2, 2]].map(satir => h('div', { class: 'ders' },
        h('div', { class: 'kimlik' }, h('i', { class: 'taslak' }), h('i', { class: 'taslak' })),
        satir.map((n, i) => h('div', { class: 'hucre' }, h('span', { class: 'etiket' }, TURLER[i][1]),
          h('div', { class: 'grup' }, Array.from({ length: n }, () => h('i', { class: 'balon' })))))))))];

  const cikti = [];
  const son = yoldan.get(oku('son', ''));
  if (son) cikti.push(h('div', { class: 'devam' }, h('span', {}, 'Kaldığın yer: ', h('a', { href: okuAdresi(son) }, son.baslik), `, ${son.ders.ad}`)));

  const donemler = new Map();
  for (const d of A.dersler) (donemler.get(d.donem) || donemler.set(d.donem, []).get(d.donem)).push(d);
  [...donemler].sort((a, b) => donemPuani(b[0]) - donemPuani(a[0])).forEach(([donem, liste], i) => {
    const ilkSinav = d => siradaki(d)[0]?.tarih || '9999';
    liste.sort((a, b) => ilkSinav(a).localeCompare(ilkSinav(b)) || a.ad.localeCompare(b.ad, 'tr'));
    cikti.push(h('section', { class: 'donem' },
      h('div', { class: 'donemUst' },
        h(i ? 'h2' : 'h1', {}, donem || 'Dönemi yazılmamış dersler'),
        !i && h('div', { class: 'aciklik' },
          h('span', {}, h('i', { class: 'balon' }), 'Bekliyor'), h('span', {}, h('i', { class: 'balon dolu' }), 'Çalışıldı'))),
      h('div', { class: 'form' },
        h('div', { class: 'sutunlar' }, h('span', {}, ''), TURLER.map(([t, ad]) => h('a', { href: '#tur/' + t }, ad))),
        liste.map(dersSatiri))));
  });
  return cikti;
}

function dersSayfasi(d) {
  const kodlar = [d.kod, d.donem, d.hoca].filter(Boolean).map(x => h('span', {}, x));
  return [h('div', { class: 'sayfa' }, geri(), h('h1', {}, d.ad),
    h('div', { class: 'kunye' }, kodlar,
      siradaki(d).map(s => h('span', { class: 'sinav' }, `${TUR_ADI[s.tur]} ${tarih(s.tarih)}, ${kalanYazi(kalan(s.tarih))}`)),
      A.depo && h('a', { href: github(`edit/${A.dal || 'main'}/dersler/${encodeURIComponent(d.id)}/ders.json`), target: '_blank', rel: 'noopener' }, 'Ders bilgilerini düzenle')),
    TURLER.map(([tur, ad]) => {
      const l = d.dosyalar[tur];
      return h('section', { class: 'bolum' },
        h('div', {}, h('h2', {}, ad), h('p', { class: 'say' }, l.length ? l.length + ' dosya' : 'Henüz dosya yok'),
          A.depo && h('a', { href: yukleAdresi(d, tur), target: '_blank', rel: 'noopener', 'aria-label': `${ad} bölümüne dosya ekle` }, 'Dosya ekle')),
        l.length ? h('ul', { class: 'dosyalar' }, l.map(f => dosyaSatiri(f))) : h('p', { class: 'bosluk' }, 'Eklediğin dosyalar burada görünür.'));
    }))];
}

function listeSayfasi(baslik, liste, bosYazi) {
  return [h('div', { class: 'sayfa' }, geri(), h('h1', {}, baslik), h('div', { class: 'kunye' }, h('span', {}, liste.length + ' dosya')),
    liste.length ? h('ul', { class: 'dosyalar' }, liste.map(f => dosyaSatiri(f, true))) : h('p', { class: 'bosluk' }, bosYazi))];
}

function aramaSayfasi(q) {
  const kelimeler = sade(q).split(/\s+/).filter(Boolean);
  const uyan = s => kelimeler.every(k => s.includes(k));
  const dersler = A.dersler.filter(d => uyan(sade([d.ad, d.kod, d.hoca].join(' '))));
  const liste = dosyalar.filter(f => uyan(f.metin));
  const sayfa = listeSayfasi(`“${q}” için sonuçlar`, liste, dersler.length ? 'Bu derste henüz dosya yok.' : 'Eşleşen dosya yok. Daha kısa bir kelimeyle dene.');
  if (dersler.length) sayfa[0].querySelector('.kunye').append(...dersler.map(d => h('a', { href: dersAdresi(d) }, d.ad + ' dersini aç')));
  return sayfa;
}

// ---- Okuyucu
const okuyucu = $('okuyucu');
const kucuk = matchMedia('(max-width:860px),(pointer:coarse)');
let acik = null, geriAdres = '#';
const komsu = n => { const l = acik.ders.dosyalar[acik.tur]; return l[l.indexOf(acik) + n]; };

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
  $('dersFormu').showModal();
}
$('dersEkle').onclick = dersFormuAc;
$('fVazgec').onclick = () => $('dersFormu').close();
$('dersFormu').querySelector('form').onsubmit = () => {
  const v = id => $(id).value.trim();
  const klasor = sade([v('fKod'), v('fAd')].join(' ')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const sinavlar = [['vize', v('fVize')], ['final', v('fFinal')]].filter(s => s[1]).map(([tur, t]) => ({ tur, tarih: t }));
  const icerik = JSON.stringify({ ad: v('fAd'), kod: v('fKod'), donem: v('fDonem'), hoca: v('fHoca'), sinavlar }, null, 2) + '\n';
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
  if (q) sayfa = aramaSayfasi(q);
  else if (ders) { sayfa = dersSayfasi(ders); baslik = `${ders.ad}, ${A.baslik}`; }
  else if (tur) sayfa = listeSayfasi(TUR_ADI[tur], dosyalar.filter(f => f.tur === tur), 'Bu türde henüz dosya yok.');
  else sayfa = anaSayfa();
  document.title = baslik;
  $('icerik').replaceChildren(...sayfa);
}
let oncekiGorunum = '';
addEventListener('hashchange', () => {
  const adr = location.hash.slice(1);
  if (adr === 'icerik') return;
  const okuma = adr.startsWith('oku/');
  if (!okuma && adr !== oncekiGorunum) { $('ara').value = ''; }
  ciz();
  if (!okuma) { if (adr !== oncekiGorunum) scrollTo(0, 0); oncekiGorunum = adr; }
});
$('ara').oninput = ciz;
$('ad').onclick = () => { $('ara').value = ''; if (!location.hash) ciz(); };
addEventListener('keydown', e => {
  if (e.key === '/' && !e.target.closest('input,textarea') && !document.querySelector('dialog[open]')) { e.preventDefault(); $('ara').focus(); }
});

// ---- Tema
const koyuMu = () => (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark';
const temaYaz = () => { $('tema').textContent = koyuMu() ? 'Açık' : 'Koyu'; $('tema').setAttribute('aria-label', koyuMu() ? 'Açık temaya geç' : 'Koyu temaya geç'); };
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
