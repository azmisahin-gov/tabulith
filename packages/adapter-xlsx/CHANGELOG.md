# @tabulith/adapter-xlsx

## 1.3.2

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@1.6.0
  - @tabulith/parser-core@1.8.1

## 1.3.0 — 2026-12-16

### Değişti

- BIFF (XLS) `FILEPASS` kaydı, çalışma kitabı okunmadan önce algılanıyor ve dosya
  `ENCRYPTION_UNSUPPORTED` ile açıkça reddediliyor. Önceden parola verildiğinde doğru parola
  bile `WRONG_PASSWORD` olarak raporlanıyor, desteklenmeyen şifreleme destekleniyormuş gibi
  görünüyordu. Parola verilse de verilmese de artık aynı açık hata üretilir.
- Hata ayrıntısı, şifresiz `.xlsx` kopyası gerektiğini kullanıcıya söyler.

### Eklendi

- Şifreli XLS davranışını sınayan birim testi (FILEPASS kaydı test içinde üretilir).

## 1.2.0

### Minor Changes

- 4a55bf2: Veri oturumları için isteğe bağlı `veri_miktari` alanı, XLSX/PDF/ZIP/CSV başlık ve sütun
  önizleme API'si ve CSV/JSONL dışa aktarma maskeleme seçenekleri eklendi. Dışa aktarma şeması
  `1.2.0` sürümüne yükseltildi.

### Patch Changes

- Updated dependencies [4a55bf2]
  - @tabulith/record-schema@1.1.0
  - @tabulith/parser-core@1.3.0

## 1.1.3

### Patch Changes

- Updated dependencies
  - @tabulith/parser-core@1.2.1

## 1.1.2

### Patch Changes

- Updated dependencies
  - @tabulith/parser-core@1.2.0
  - @tabulith/record-schema@1.0.2

## 1.1.1

### Patch Changes

- c4cf92c: ZIP içindeki sıkıştırılmamış XLSX/PDF üyelerinin doğru tanınması, PDF şifreli bayrağının
  PDF.js metaverisinden üretilmesi, OCR sayfa denemelerinin sınırlandırılması, OCR varlık
  URL'lerinin aynı origin ile sınırlandırılması, MIME/dosya adı güvenlik uyarıları, kapsam
  eşiği ve yayın hattı düzeltmeleri.
- Updated dependencies [c4cf92c]
  - @tabulith/parser-core@1.1.0
  - @tabulith/record-schema@1.0.1

## 1.1.0

### Minor Changes

- Şifreli OOXML/XLSX (Agile ve Standard) desteği, Vodafone/Turkcell/Türk Telekom sentetik
  operatör profilleri, operatör altın fixture seti ve SDK tarball iç entegrasyon pilotu
  eklendi.

## 1.0.0

### Major Changes

- Tabulith 1.0.0 kararlı SDK sürümü: yerel OCR adaptörü, PDF OCR yedeği, OCR dil paketi doğrulama akışı, genişletilmiş public API dokümantasyonu ve kararlı paket metadata’sı eklendi.

### Patch Changes

- Updated dependencies
  - @tabulith/parser-core@1.0.0
  - @tabulith/record-schema@1.0.0

## 0.2.0

### Minor Changes

- XLSX/XLS, PDF metin ve ZIP adaptörleri eklendi; ortak tablo kaydı dönüşümü, arşiv kaynak
  konumu, şifreli PDF/ZIP akışı, genişletilmiş destek matrisi ve Chromium uçtan uca testi
  tamamlandı.

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@0.2.0
  - @tabulith/parser-core@0.2.0
