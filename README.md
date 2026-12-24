# Ders defterim

İAÜ ve İÜ derslerinin kaynak dosyalarını ve sınav hazırlık sayfalarını bir arada tutan site.

**Site:** https://geylanikaragenc.com/ders-arsivi/

## Ders eklemek

Sitede **Ders ekle** düğmesine bas, formu doldur. GitHub hazır doldurulmuş açılır; "Commit changes" ile kaydet. Dersin klasörleri kendiliğinden oluşur.

## Dosya eklemek

Ders sayfasında ilgili bölümün **Dosya ekle** bağlantısına bas, dosyaları sürükle, "Commit changes" ile kaydet. Site birkaç dakika içinde güncellenir. Tarayıcıdan yüklemede dosya başına sınır 25 MB'dir.

## Klasör düzeni

```
dersler/
  sya203-kriptografi-temelleri/
    ders.json      üniversite (iau, iu), ad, kod, dönem, öğretim üyesi, sınav tarihleri, bağlantılar
    kaynaklar/     PDF, sunum, ders notu
    quiz/  vize/  final/  odev/
```

- Herkese açılmaması gereken dosyalar (ders kitabı, sunum, üzerinde öğrenci numarası olan ödev) yüklenmez, `ders.json` içindeki `baglantilar` listesine Google Drive bağlantısı yazılır: `{ "tur": "kaynaklar", "baslik": "Ders kitabı", "url": "https://drive.google.com/…", "aciklama": "" }`. Bağlantı yalnızca o dosyaya erişimi olan hesapta açılır.
- Üniversiteler `ayar.json` içindedir.
- HTML dosyalarının adı sayfanın `<title>` etiketinden, diğerlerininki dosya adından gelir (`hafta-3_integral.pdf`, "Hafta 3 integral" olur).
- Görselleri olan bir çalışma sayfası, içinde `index.html` bulunan bir klasör olarak konabilir.
- "Çalıştım" işaretleri yalnızca kullandığın tarayıcıda saklanır.

> Bu depo ve site herkese açıktır. Paylaşma hakkın olmayan dosyaları ekleme.
