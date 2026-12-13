# Tarayıcı Desteği

Otomatik uçtan uca test, Chromium 156 (Linux) üzerinde CSV, XLSX, şifreli XLSX (Agile ve
Standard), XLS, PDF, ZIP, şifreli ZIP ve taranmış PDF/OCR dosyalarıyla çalıştırılmıştır.
Diğer tarayıcı ve cihazlar hedef matristir; “test edildi” sütunu gerçek test sonucu olmadan
doldurulmaz.

| Tarayıcı                  | Hedef          | Test edildi                |
| ------------------------- | -------------- | -------------------------- |
| Chrome / Chromium         | Masaüstü       | Evet (Chromium 156, Linux) |
| Chrome                    | Android        | Hayır                      |
| Edge (son iki kararlı)    | Masaüstü       | Hayır                      |
| Firefox (son iki kararlı) | Masaüstü       | Hayır                      |
| Safari (son iki kararlı)  | Masaüstü + iOS | Hayır                      |

## Test edilen akış

`pnpm e2e:smoke`, üretim derlemesini Chromium'da açar ve şunları doğrular:

- CSV, XLSX, XLS, PDF ve ZIP dosyaları için ikişer kayıt üretimi.
- Şifreli XLSX (Agile ve Standard) ve şifreli PDF için parola alanının kullanılması ve
  ikişer kayıt üretimi.
- Şifreli ZIP için parola alanının kullanılması.
- XLSX ve PDF üyelerini birlikte içeren ZIP arşivinden dört kayıt üretimi.
- OCR dil paketlerinin indirilmesi, SHA-256 doğrulaması ve taranmış PDF'in iki kayda
  dönüştürülmesi; tüm OCR kayıtlarının inceleme durumunda olması.
- Özet ekranı, sayım mutabakatı ve JSONL indirme.
- Service worker etkinleştikten sonra çevrimdışı yeniden açılış.
- Çevrimdışı CSV, PDF ve OCR işleme (PDF worker'ı, yazı tipleri ve OCR varlıkları
  önbellekten).
- Sayfa hatası oluşmaması.

## Bilinen tarayıcı sınırları

- PDF işleme PDF.js worker'ı ve `OffscreenCanvas`/Web Worker desteğine bağlıdır.
- OCR, iç içe Web Worker, WASM ve Cache Storage desteğine bağlıdır. Gerekli OCR varlıkları
  indirilmeden çevrimdışı OCR yapılamaz.
- Çok büyük dosyalar mobil cihaz belleğini tüketebilir; test edilmemiş boyutlar
  destekleniyor diye duyurulmaz.
- PWA kurulumu ve dosya sistemi API'leri tarayıcıya göre değişir; temel dosya seçimi her
  zaman `<input type="file">` ile yedeklenir.

## Temel yol

- Dosya seçimi `<input type="file">` ve sürükle-bırak ile yapılır.
- File System Access API yalnız özellik tespitiyle ek kolaylık sağlar; temel işlev ona
  bağımlı değildir.
- PWA kurulumu desteklenmiyorsa uygulama normal web uygulaması olarak çalışır.
- Büyük dosyaların mobil cihazda işlenmesi bellek sınırlarına bağlıdır; test edilmemiş
  boyutlar destekleniyor diye duyurulmaz.
