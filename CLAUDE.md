# Ders defterim (ders-arsivi)

Statik site; derleme aracı veya bağımlılık yok. Kullanıcıyla Türkçe konuş, arayüz metinleri Türkçe.

- İçerik `dersler/<kod-ad>/{kaynaklar,quiz,vize,final,odev}/` altında, ders bilgisi `ders.json` içinde:
  `{"universite":"iau|iu","ad","kod","donem":"2026-2027 Güz","hoca","sinavlar":[{"tur":"vize","tarih":"2027-01-05"}],"baglantilar":[{"tur","baslik","url","aciklama"}]}`
- İÜ ders klasörleri `iu-` ile, İAÜ klasörleri ders koduyla başlar. Üniversiteler `ayar.json` içinde.
- Hazırlanan her çalışma `.html` dosyasını ilgili ders ve bölüme koy, kaynağını `kaynaklar/` altına ekle.
- Çalışma sayfaları tek dosya, `lang="tr"`, anlamlı `<title>` ve `<meta name="description">` içermeli (sitede başlık ve açıklama olarak görünür), telefonda da okunmalı.
- `arsiv.js` üretilen dosyadır, elle değiştirme: `node araclar/arsivle.mjs`. main'e her push'ta Actions bunu yeniler ve GitHub Pages'e yayınlar.
- Depo ve site herkese açık: kişisel bilgi (öğrenci numarası, iletişim, not) ekleme. Ders kitabı, hoca sunumu ve kapağında numara olan ödevleri yükleme; `baglantilar` ile Drive bağlantısı ver.
- Tasarım okul defteridir: İAÜ lacivert kaplı kareli, İÜ yeşil kaplı çizgili defter; kapakta kırmızı çerçeveli etiket, kenarda renkli ayraçlar (bölümler), çalışılan dosyada kırmızı kalem tiki. Koyu tema kara tahta. El yazısı Patrick Hand, metin Archivo. Defter yaprağında satır yüksekliği 32 pikselin katı kalmalı, yoksa yazılar çizgiye oturmaz.
