# Tabulith 1.1.1 sürüm notları

## Öne çıkanlar

- ZIP içindeki sıkıştırılmamış (store) XLSX ve PDF üyeleri artık doğru tanınır.
- PDF şifreli bayrağı PDF.js metaverisindeki gerçek şifreleme bilgisine dayanır.
- OCR deneme sayısı `maxOcrPages` ile sınırlanır; OCR varlıkları yalnız aynı origin’den
  yüklenir.
- MIME uyuşmazlığı ve şüpheli dosya adı uyarıları eklendi; indirme adı sanitize edilir.
- Kapsam eşiği, Chromium E2E ve yayın hattı kalite kapıları güçlendirildi.

## Paketler

- `@tabulith/parser-core`: ZIP kapsayıcı tanıma, dosya adı/MIME güvenliği ve yeni dışa
  açık yardımcılar.
- `@tabulith/adapter-xlsx`: OOXML algılama ZIP merkezi dizinine dayanır.
- `@tabulith/adapter-zip`: Sıkıştırılmamış XLSX/PDF üyeleri ve iç içe arşivler doğru işlenir.
- `@tabulith/adapter-pdf`: Şifreli bayrağı metaveriden üretilir; OCR deneme sınırı uygulanır.
- `@tabulith/adapter-ocr`: OCR varlık URL doğrulaması sıkılaştırıldı.
- `@tabulith/worker-protocol`: İsteğe bağlı `mimeType` alanı eklendi.
- `@tabulith/record-schema` ve `@tabulith/validation`: Doğrulama dayanıklılığı ve kapsam
  testleri genişletildi.

## Testler

- 167 birim/altın testi geçti.
- Chromium E2E; CSV, XLSX, şifreli XLSX, XLS, PDF, şifreli PDF, ZIP, şifreli ZIP,
  XLSX/PDF karışık ZIP, OCR ve çevrimdışı CSV/PDF/OCR akışlarını kapsar.
- Kapsam eşiği: core/schema/validation ≥ %90, diğer paketler ≥ %80.
- GitHub Actions; format, lint, typecheck, test, kapsam, build, paket sınırı, fixture,
  paket içeriği, SDK tüketici/pilot ve E2E adımlarını çalıştırır.

## Bilinen sınırlar

- Chromium dışındaki gerçek tarayıcı/cihaz matrisi henüz çalıştırılmamıştır.
- OCR deneyseldir; OCR kayıtları inceleme durumundadır.
- CryptoAPI/RC4 ve BIFF `FILEPASS` şifrelemesi desteklenmez.
- Operatör profilleri sentetiktir; resmî operatör şartnamesi değildir.
- Bu sürümde npm registry’ye gerçek yayın yapılmamıştır; yayın kapısı
  `NPM_PUBLISH_ENABLED=true` olana kadar kapalıdır.
