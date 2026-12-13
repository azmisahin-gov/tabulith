# Tarayıcı Desteği

Otomatik uçtan uca test, Chromium 156 (Linux) üzerinde CSV, XLSX, XLS, PDF, ZIP ve şifreli
ZIP dosyalarıyla çalıştırılmıştır. Diğer tarayıcı ve cihazlar hedef matristir; “test edildi”
sütunu gerçek test sonucu olmadan doldurulmaz.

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
- Şifreli ZIP için parola alanının kullanılması.
- Özet ekranı, sayım mutabakatı ve JSONL indirme.
- Service worker etkinleştikten sonra çevrimdışı yeniden açılış.
- Çevrimdışı CSV ve PDF işleme (PDF worker'ı ve standart yazı tipleri precache'ten).
- Sayfa hatası oluşmaması.

## Bilinen tarayıcı sınırları

- PDF işleme PDF.js worker'ı ve `OffscreenCanvas`/Web Worker desteğine bağlıdır.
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
