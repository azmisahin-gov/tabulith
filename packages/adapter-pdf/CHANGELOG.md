# @tabulith/adapter-pdf

## 1.4.1

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@1.6.0
  - @tabulith/parser-core@1.8.1

## 1.3.0

### Minor Changes

- Profil `reportedCountLabel` etiketiyle bildirilen kayıt sayısı okunur; satır veri sayılmaz
  ve `REPORTED_COUNT` nedeniyle atlanır.

## 1.2.0

### Minor Changes

- 4a55bf2: Veri oturumları için isteğe bağlı `veri_miktari` alanı, XLSX/PDF/ZIP/CSV başlık ve sütun
  önizleme API'si ve CSV/JSONL dışa aktarma maskeleme seçenekleri eklendi. Dışa aktarma şeması
  `1.2.0` sürümüne yükseltildi.

### Patch Changes

- Updated dependencies [4a55bf2]
  - @tabulith/record-schema@1.1.0
  - @tabulith/parser-core@1.3.0

## 1.1.0

### Minor Changes

- PDF adaptörü başlığı sonraki sayfalara taşıyor, eksik hücreleri içeriğe göre hizalıyor ve
  bilgi/lejant satırlarını veri saymıyor. Yön sütunu boşsa tip kodundan yön çıkarılıyor.
  Bilirkişi operatör kod sözlüğü ve `turkcell-tr-pdf` profili eklendi.

### Patch Changes

- Updated dependencies
  - @tabulith/parser-core@1.2.1

## 1.0.2

### Patch Changes

- Updated dependencies
  - @tabulith/parser-core@1.2.0
  - @tabulith/record-schema@1.0.2

## 1.0.1

### Patch Changes

- c4cf92c: ZIP içindeki sıkıştırılmamış XLSX/PDF üyelerinin doğru tanınması, PDF şifreli bayrağının
  PDF.js metaverisinden üretilmesi, OCR sayfa denemelerinin sınırlandırılması, OCR varlık
  URL'lerinin aynı origin ile sınırlandırılması, MIME/dosya adı güvenlik uyarıları, kapsam
  eşiği ve yayın hattı düzeltmeleri.
- Updated dependencies [c4cf92c]
  - @tabulith/parser-core@1.1.0
  - @tabulith/adapter-ocr@1.0.1
  - @tabulith/record-schema@1.0.1

## 1.0.0

### Major Changes

- Tabulith 1.0.0 kararlı SDK sürümü: yerel OCR adaptörü, PDF OCR yedeği, OCR dil paketi doğrulama akışı, genişletilmiş public API dokümantasyonu ve kararlı paket metadata’sı eklendi.

### Patch Changes

- Updated dependencies
  - @tabulith/adapter-ocr@1.0.0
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
