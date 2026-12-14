# Tabulith 1.2.0 sürüm notları

## Eklendi

- `@tabulith/record-schema`: Veri oturumları için isteğe bağlı `veri_miktari` alanı.
  - `ham`, `bayt`, `birim` ve `okunamadi` alt alanları.
  - Boş, açık `0`, okunamayan ve uygulanamaz değerler birbirinden ayrılır.
  - Dışa aktarma şeması `1.2.0` sürümüne yükseltildi.
- `@tabulith/parser-core`: `parseDataVolume()` ve `DATA_VOLUME_UNREADABLE` uyarısı.
- `@tabulith/profile-telecom-tr`: `dataVolume` sütun takma adları.
- `@tabulith/parser-core`: `parser.preview()` başlık ve sütun önizleme API'si.
- `@tabulith/adapter-csv`, `@tabulith/adapter-xlsx`, `@tabulith/adapter-pdf` ve
  `@tabulith/adapter-zip`: Tam kayıt üretmeden başlık hücreleri, eşleşen profil alanları,
  belirsiz alanlar ve eşleşmeyen sütunlar okunabilir.
- `@tabulith/export-csv` ve `@tabulith/export-jsonl`: `maskParties`, `includeRawData` ve
  `maskedFieldFlag` maskeleme seçenekleri.
  - `maskParties: true` taraf ham/E.164 alanlarını maskeler.
  - `includeRawData` verilmezse maskeli çıktıda ham satır/hücreler de çıkarılır.
  - Maskeleme durumu `numara_maskelendi` ve `ham_veri_dahil_edildi` alanlarıyla bildirilir.
- CSV çıktısına `veri_miktari.*` sütunları eklendi.

## Doğrulama

- Biçim, lint, tip denetimi ve üretim derlemesi geçti.
- Birim, altın veri ve kapsam testleri geçti: **20 test dosyası, 205 test**.
- Kapsam eşikleri geçildi; `adapter-zip` kapsamı %84,55.
- Paket sınırı, fixture gizlilik, `npm pack` içerik ve yayın hazırlığı kontrolleri geçti.
- Harici SDK tüketici testi geçti: 2 kayıt, şema `1.2.0`.
- SDK iç entegrasyon pilotu geçti: 4 CSV + 2 şifreli XLSX kaydı.
- Chromium E2E duman testi geçti: CSV, XLSX, şifreli XLSX, XLS, PDF, şifreli PDF, ZIP,
  şifreli ZIP, karışık ZIP, operatör profilleri, OCR, JSONL indirme, başarısız iş manifesti
  ve çevrimdışı akışlar.

## Paket sürümleri

- `@tabulith/record-schema` 1.1.0
- `@tabulith/parser-core` 1.3.0
- `@tabulith/profile-telecom-tr` 1.5.0
- `@tabulith/adapter-csv` 1.1.0
- `@tabulith/adapter-xlsx` 1.2.0
- `@tabulith/adapter-pdf` 1.2.0
- `@tabulith/adapter-zip` 1.1.0
- `@tabulith/export-csv` 1.1.0
- `@tabulith/export-jsonl` 1.1.0
- `@tabulith/validation` 1.0.3
- `@tabulith/worker-protocol` 1.1.1
- Uygulama sürümü 1.2.0.

## Not

- Birim hücrede belirtilmemişse veri miktarı bayt kabul edilir.
- Maskeleme varsayılan olarak kapalıdır; ham veri içeren çıktı için kullanıcıya uyarı
  gösterilmelidir.
- Operatör profilleri sentetiktir; gerçek döküm için kaynak dokümanıyla doğrulama gerekir.
