# Ders arşivi

Üniversite derslerinin kaynak dosyalarını ve sınav hazırlık sayfalarını bir arada tutan site.

**Site:** https://geylanikaragenc.github.io/ders-arsivi/

## Ders eklemek

Sitede **Ders ekle** düğmesine bas, formu doldur. GitHub hazır doldurulmuş açılır; "Commit changes" ile kaydet. Dersin klasörleri kendiliğinden oluşur.

## Dosya eklemek

Ders sayfasında ilgili bölümün **Dosya ekle** bağlantısına bas, dosyaları sürükle, "Commit changes" ile kaydet. Site birkaç dakika içinde güncellenir. Tarayıcıdan yüklemede dosya başına sınır 25 MB'dir.

## Klasör düzeni

```
dersler/
  mat-201-diferansiyel-denklemler/
    ders.json      ad, kod, dönem, öğretim üyesi, sınav tarihleri
    kaynaklar/     PDF, sunum, ders notu
    quiz/  vize/  final/  odev/
```

- HTML dosyalarının adı sayfanın `<title>` etiketinden, diğerlerininki dosya adından gelir (`hafta-3_integral.pdf`, "Hafta 3 integral" olur).
- Görselleri olan bir çalışma sayfası, içinde `index.html` bulunan bir klasör olarak konabilir.
- "Çalıştım" işaretleri yalnızca kullandığın tarayıcıda saklanır.

> Bu depo ve site herkese açıktır. Paylaşma hakkın olmayan dosyaları ekleme.
