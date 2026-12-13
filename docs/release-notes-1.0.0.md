# Tabulith 1.0.0 — Kararlı Sürüm Notları

Yayın tarihi: 13 Aralık 2026

Tabulith 1.0.0, yerel-öncelikli PWA'yı ve TypeScript SDK paketlerini kararlı sürüm
çizgisine taşır. Bu sürümde taranmış PDF için yerel OCR, OCR dil paketi doğrulama akışı,
genişletilmiş public API dokümantasyonu ve harici SDK tüketici testi eklendi.

## Öne çıkanlar

- **Yerel OCR:** `@tabulith/adapter-ocr` Tesseract.js motorunu, yerel worker'ı ve
  indirilebilir `tur`/`eng` dil paketlerini aynı origin'den sunar. OCR yalnız metin katmanı
  yetersiz PDF sayfalarında çalışır.
- **OCR güvenliği:** Dil paketleri boyut ve SHA-256 ile doğrulanır, Cache Storage'a alınır ve
  çevrimdışı kullanılabilir. Görüntü veya OCR metni hiçbir uzak servise gönderilmez.
- **İnceleme garantisi:** OCR kayıtları `kalite.durum: "inceleme"` olur; düşük güven
  `OCR_LOW_CONFIDENCE`, inceleme `OCR_RECORD_REVIEW` uyarısıyla raporlanır.
- **Manifest görünürlüğü:** `calisma_ortami.ocr_motoru`, `ocr_motor_surumu`, `ocr_dilleri`
  ve `kaynak_birimleri[].ocr_kullanildi` alanları doldurulur.
- **ZIP içinde OCR:** `createZipAdapter({ innerAdapters })` ile arşiv üyelerine OCR
  destekli PDF adaptörü verilebilir.
- **Public SDK:** `docs/api.md`, çalışan `examples/sdk-kullanim` örneği, CycloneDX SBOM ve
  harici tüketici doğrulama betiği eklendi.
- **Kararlı metadata:** Paketler `1.0.0` sürümünde, `publishConfig.provenance: true`,
  Apache-2.0 lisansı, Node.js `>=20.19` ve tam `exports`/`files` alanlarıyla yayımlanır.

## Paketler

- `@tabulith/record-schema@1.0.0`
- `@tabulith/parser-core@1.0.0`
- `@tabulith/adapter-csv@1.0.0`
- `@tabulith/adapter-xlsx@1.0.0`
- `@tabulith/adapter-pdf@1.0.0`
- `@tabulith/adapter-ocr@1.0.0` (yeni)
- `@tabulith/adapter-zip@1.0.0`
- `@tabulith/profile-telecom-tr@1.0.0`
- `@tabulith/validation@1.0.0`
- `@tabulith/export-jsonl@1.0.0`
- `@tabulith/export-csv@1.0.0`
- `@tabulith/worker-protocol@1.0.0`

## API ve şema etkisi

- Şema sürümü `1.1.0` ve manifest sürümü `1.1.0` olarak korunmuştur.
- `AdapterEvent` birliğine `environment` olayı eklendi; özel adaptörler bunu yok sayabilir.
- `UnitDescriptor.ocrUsed` ve `SourceUnitAccount.ocr_kullanildi` OCR kullanımını bildirir.
- `WorkerStartRequest.ocr` alanı OCR'ın etkin olduğunu ve dil listesini taşır.
- `@tabulith/adapter-zip` için geriye uyumlu `createZipAdapter()` fabrikası eklendi.

## Güvenlik ve gizlilik

- OCR dil paketleri ve WASM dosyaları yalnız aynı origin'den gelir; çalışma zamanı CDN
  bağımlılığı yoktur.
- Dil paketleri ana uygulama precache listesine alınmaz; kullanıcı onayıyla indirilir.
- Parola, dosya, telefon numarası ve OCR metni loglanmaz ve dışa gönderilmez.
- `pnpm audit --audit-level high` ve fixture gizlilik kontrolü CI'da çalışır.

## Doğrulama

Bu sürümde çalıştırılanlar:

- Biçim denetimi, lint, typecheck, birim/altın/sözleşme testleri.
- Üretim derlemesi ve PWA service worker precache kontrolü.
- Paket sınırı, fixture gizlidir ve `npm pack` içerik kontrolleri.
- Harici SDK tüketici testi (yerel tarball'lardan npm kurulumu).
- Chromium uçtan uca testi: CSV, XLSX, XLS, PDF, ZIP, şifreli ZIP, OCR ve çevrimdışı
  CSV/PDF/OCR işleme.
- CycloneDX SBOM üretimi.

## Bilinen sınırlar

- OCR deneyseldir; tüm kayıtlar inceleme durumundadır. Düşük tarama kalitesi ve karışan
  karakterler otomatik düzeltilmez.
- Şifreli XLSX/XLS desteklenmez.
- Chrome, Edge, Firefox, Safari, Android ve iOS gerçek cihaz matrisi otomatik test
  kapsamında değildir; otomatik uçtan uca test Chromium ile çalışır.
- OCR dil paketleri indirilmeden çevrimdışı OCR yapılamaz.
- PDF tablo çıkarımı metin/kelime koordinatlarına dayanır; çizgisiz ve tek bloklu
  PDF'lerde sütun belirsizliği uyarı olarak raporlanır.

## Geri alma

- PWA için önceki commit'in Pages artefaktı yeniden yayımlanabilir.
- npm paketleri geri çekilmez; hatalı sürüm için yeni bir yama sürümü yayımlanır.
- Service worker `cleanupOutdatedCaches` ve `skipWaiting: false` ile eski çalışan sürümü
  bozmadan güncelleme sunar.
