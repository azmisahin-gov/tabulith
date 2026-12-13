# Çevrimdışı ve PWA

## Çevrimdışı koşulları

Uygulama şu durumlarda çevrimdışı açılabilir:

1. En az bir kez internet bağlantısıyla başarıyla açılmışsa.
2. Service worker uygulama kabuğunu önbelleğe almışsa.
3. Kullanılacak adaptör ve bağımlılıklar uygulama paketinde varsa.
4. OCR kullanılacaksa WASM ve dil modeli önceden indirilmişse.
5. Tarayıcı önbelleği kullanıcı veya tarayıcı tarafından silinmemişse.

İlk ziyaretin internetsiz yapılabileceği veya önbelleğin sonsuza kadar kalacağı iddia
edilmez.

## Önbellek politikası

- Yalnız uygulama kabuğu, hash'li JS/CSS, ikonlar ve zorunlu statik varlıklar precache edilir.
- Kullanıcı dosyaları, ham kayıtlar, parolalar ve çıktılar cache'e konmaz.
- Cache adları build sürümüyle ilişkilendirilir; eski cache kontrollü temizlenir.
- `vite-plugin-pwa` + Workbox kullanılır.

## Güncelleme

- Yeni sürüm arka planda indirilir.
- Aktif iş sürerken sayfa yenilenmez.
- Kullanıcıya `offlineReady` ve `updateAvailable` durumları gösterilir.
- Yeni service worker, güvenli durumda kullanıcı onayıyla etkinleşir.
- Eski cache, yeni uygulama başarıyla açılmadan silinmez.

## Dağıtım

GitHub Pages yalnız statik barındırma sağlar. Vite `base` değeri depo alt yoluna göre
ayarlanır (`/<repo>/`). Sunucu tarafı kod, veritabanı veya bulut parser yoktur.
