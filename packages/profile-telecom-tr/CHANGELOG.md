# @tabulith/profile-telecom-tr

## 2.0.0

### Major Changes

- Operatör adı taşıyan sentetik profiller kaldırıldı: `vodafone-tr`, `vodafone-tr-standart`,
  `turkcell-tr`, `turkcell-tr-pdf` ve `turk-telekom-tr`. Bu profiller resmî kaynak dokümanla
  doğrulanmamış, yalnız sentetik fixture ile test edilmişti. `telecomTrProfiles` artık yalnız
  operatör bağımsız `telecom-tr-genel` profilini döndürür.

## 1.5.0

### Minor Changes

- 4a55bf2: Veri oturumları için isteğe bağlı `veri_miktari` alanı, XLSX/PDF/ZIP/CSV başlık ve sütun
  önizleme API'si ve CSV/JSONL dışa aktarma maskeleme seçenekleri eklendi. Dışa aktarma şeması
  `1.2.0` sürümüne yükseltildi.

### Patch Changes

- Updated dependencies [4a55bf2]
  - @tabulith/record-schema@1.1.0
  - @tabulith/parser-core@1.3.0

## 1.4.0

### Minor Changes

- PDF adaptörü başlığı sonraki sayfalara taşıyor, eksik hücreleri içeriğe göre hizalıyor ve
  bilgi/lejant satırlarını veri saymıyor. Yön sütunu boşsa tip kodundan yön çıkarılıyor.
  Bilirkişi operatör kod sözlüğü ve `turkcell-tr-pdf` profili eklendi.

### Patch Changes

- Updated dependencies
  - @tabulith/parser-core@1.2.1

## 1.3.0

### Minor Changes

- `vodafone-tr-standart` profili eklendi: `Standart_Provisioning` XLSX düzeni,
  `dd/MM/yyyy HH:mm:ss` tarih biçimi, saniye cinsinden süre ve dosyadaki `01`/`31` tip
  kodları. Web uygulamasında beş profil seçilebiliyor.

## 1.2.0

### Minor Changes

- `telecomTrProfiles` ve `findTelecomTrProfile` dışa aktarımları eklendi. Web uygulaması
  genel profil ile üç sentetik operatör profilini birlikte seçilebilir hale getiriyor.

## 1.1.2

### Patch Changes

- Updated dependencies
  - @tabulith/parser-core@1.2.0
  - @tabulith/record-schema@1.0.2

## 1.1.1

### Patch Changes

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

## 0.1.1

### Patch Changes

- XLSX/XLS, PDF metin ve ZIP adaptörleri eklendi; ortak tablo kaydı dönüşümü, arşiv kaynak
  konumu, şifreli PDF/ZIP akışı, genişletilmiş destek matrisi ve Chromium uçtan uca testi
  tamamlandı.
- Updated dependencies
  - @tabulith/record-schema@0.2.0
  - @tabulith/parser-core@0.2.0
