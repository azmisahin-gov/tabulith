# @tabulith/worker-protocol

## 1.2.1

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@1.6.0

## 1.1.1

### Patch Changes

- Updated dependencies [4a55bf2]
  - @tabulith/record-schema@1.1.0

## 1.1.0

### Minor Changes

- Fatal hata ve iptal durumlarında kısmi kaynak muhasebesi taşıyan `manifest` olayı
  eklendi. Bilinmeyen operatör profili artık `PROFILE_UNKNOWN` hatasıyla açıkça
  raporlanıyor. Başarısız veya iptal edilen işlerde kısmi manifest indirilebiliyor.

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@1.0.2

## 1.0.1

### Patch Changes

- c4cf92c: ZIP içindeki sıkıştırılmamış XLSX/PDF üyelerinin doğru tanınması, PDF şifreli bayrağının
  PDF.js metaverisinden üretilmesi, OCR sayfa denemelerinin sınırlandırılması, OCR varlık
  URL'lerinin aynı origin ile sınırlandırılması, MIME/dosya adı güvenlik uyarıları, kapsam
  eşiği ve yayın hattı düzeltmeleri.
- Updated dependencies [c4cf92c]
  - @tabulith/record-schema@1.0.1

## 1.0.0

### Major Changes

- Tabulith 1.0.0 kararlı SDK sürümü: yerel OCR adaptörü, PDF OCR yedeği, OCR dil paketi doğrulama akışı, genişletilmiş public API dokümantasyonu ve kararlı paket metadata’sı eklendi.

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@1.0.0

## 0.1.1

### Patch Changes

- XLSX/XLS, PDF metin ve ZIP adaptörleri eklendi; ortak tablo kaydı dönüşümü, arşiv kaynak
  konumu, şifreli PDF/ZIP akışı, genişletilmiş destek matrisi ve Chromium uçtan uca testi
  tamamlandı.
- Updated dependencies
  - @tabulith/record-schema@0.2.0
