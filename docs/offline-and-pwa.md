# Çevrimdışı ve PWA

## Çevrimdışı koşulları

Uygulama şu durumlarda çevrimdışı açılabilir:

1. En az bir kez internet bağlantısıyla başarıyla açılmışsa.
2. Service worker uygulama kabuğunu önbelleğe almışsa.
3. Kullanılacak adaptör ve bağımlılıklar uygulama paketinde varsa (CSV, XLSX/XLS, PDF ve
   ZIP adaptörleri precache edilir).
4. OCR kullanılacaksa WASM, worker ve seçili dil modelleri önceden indirilmişse.
5. Tarayıcı önbelleği kullanıcı veya tarayıcı tarafından silinmemişse.

İlk ziyaretin internetsiz yapılabileceği veya önbelleğin sonsuza kadar kalacağı iddia
edilmez.

## Önbellek politikası

- Yalnız uygulama kabuğu, hash'li JS/CSS/MJS, ikonlar, PDF.js worker'ı, PDF standart yazı
  tipleri ve zorunlu statik varlıklar precache edilir.
- Kullanıcı dosyaları, ham kayıtlar, parolalar ve çıktılar cache'e konmaz.
- Cache adları build sürümüyle ilişkilendirilir; eski cache kontrollü temizlenir.
- `vite-plugin-pwa` + Workbox kullanılır. Precaching için 8 MB dosya sınırı tanımlıdır;
  OCR varlıkları bu sınıra ve precache listesine dahil edilmez.
- PDF.js worker'ı ayrı bir aynı-origin asset olarak yüklenir; çevrimdışı PDF işleme için
  bu asset de precache kapsamındadır.
- PDF standart yazı tipleri `pnpm build` sırasında `apps/web/public/pdfjs/` altına
  kopyalanır ve aynı-origin sunulur.
- OCR worker'ı, LSTM WASM çekirdeği ve dil modelleri `pnpm build` sırasında
  `apps/web/public/ocr/` altına hazırlanır. Dil modelleri ve WASM ana precache listesine
  alınmaz; kullanıcı ilk OCR kullanımında indirir. İndirilen varlıklar
  `tabulith-ocr-varliklari-v1` Cache Storage alanında tutulur ve service worker
  `CacheFirst` yoluyla çevrimdışı sunar.

## Doğrulanan çevrimdışı akış

Chromium uçtan uca testi şunları doğrular:

1. Uygulama çevrimiçi açılır ve service worker etkinleşir.
2. Sayfa yeniden yüklenir ve service worker tarafından kontrol edilir.
3. Ağ bağlantısı kapatılır.
4. Uygulama kabuğu çevrimdışı açılır.
5. CSV ve PDF dosyaları çevrimdışı ayrıştırılır; JSONL indirilir.
6. OCR paketleri indirildikten sonra taranmış PDF çevrimdışı OCR ile ayrıştırılır.

## Güncelleme

- Yeni sürüm arka planda indirilir.
- Aktif iş sürerken sayfa yenilenmez.
- Kullanıcıya `offlineReady` ve `updateAvailable` durumları gösterilir.
- Yeni service worker, güvenli durumda kullanıcı onayıyla etkinleşir.
- Eski cache, yeni uygulama başarıyla açılmadan silinmez.

## Dağıtım

GitHub Pages yalnız statik barındırma sağlar. Vite `base` değeri depo alt yoluna göre
ayarlanır (`/<repo>/`). Sunucu tarafı kod, veritabanı veya bulut parser yoktur.
