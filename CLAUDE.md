# Ders arşivi

Statik site; derleme aracı veya bağımlılık yok. Kullanıcıyla Türkçe konuş, arayüz metinleri Türkçe.

- İçerik `dersler/<kod-ad>/{kaynaklar,quiz,vize,final,odev}/` altında, ders bilgisi `ders.json` içinde:
  `{"ad","kod","donem":"2026-2027 Güz","hoca","sinavlar":[{"tur":"vize","tarih":"2027-01-05"}]}`
- Hazırlanan her çalışma `.html` dosyasını ilgili ders ve bölüme koy, kaynağını `kaynaklar/` altına ekle.
- Çalışma sayfaları tek dosya, `lang="tr"`, anlamlı `<title>` ve `<meta name="description">` içermeli (sitede başlık ve açıklama olarak görünür), telefonda da okunmalı.
- `arsiv.js` üretilen dosyadır, elle değiştirme: `node araclar/arsivle.mjs`. main'e her push'ta Actions bunu yeniler ve GitHub Pages'e yayınlar.
- Depo ve site herkese açık: kişisel bilgi veya paylaşılamayacak dosya ekleme.
- Tasarım optik formdan gelir: beyaz kâğıt, pembe baskı, kurşun kalem dolgusu; tek yazı tipi Archivo. Dolu yuvarlak "çalışıldı" demektir.
