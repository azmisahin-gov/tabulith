# @tabulith/parser-core

## 1.8.1

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@1.6.0

## 1.6.2

### Patch Changes

- Kullanıcı teyitli saat dilimi varsayım sayılmıyor: `timezoneSource: "user"` için
  `TIMEZONE_ASSUMED` yerine engelleyici olmayan `TIMEZONE_USER_CONFIRMED` bilgi kodu üretilir.
  `timezoneSource: "profile"` davranışı aynı kalır (`TIMEZONE_ASSUMED`, kayıt `inceleme`);
  `timezoneSource: "source"` hiç uyarı üretmez.

## 1.6.1

### Patch Changes

- `PARSER_VERSION` paket sürümüyle eşitlendi; manifest `ayristirici_surumu` artık doğru sürümü
  bildiriyor (önceden 1.2.0'da sabit kalmıştı).

## 1.6.0

### Minor Changes

- `+`/`00` ile yazılan uluslararası numaralar E.164 olarak normalize edilir ve
  `PHONE_INTERNATIONAL` bilgi koduyla işaretlenir; kayıt incelemeye alınmaz.
- `0090 …` biçimindeki Türkiye numarası yerel akışa girer.

## 1.5.0

### Minor Changes

- 444/850 servis numaraları `PHONE_SERVICE_NUMBER` bilgi koduyla işaretlenir; `PHONE_SHORT_CODE`
  ile birlikte kayıt durumunu `inceleme`ye taşımaz.
- 444/850 kontrolü uzunluk kuralından önce yapılır.

## 1.4.0

### Minor Changes

- Profil `reportedCountLabel` alanı ve `reported-count` adaptör olayı eklendi. Adaptör
  kaynakta bildirilen kayıt sayısını okuduğunda manifest `sayim_mutabakati` değeri
  `eslesti`/`farkli` olarak hesaplanır; sayı yoksa `karsilastirilamiyor` kalır.

## 1.3.0

### Minor Changes

- 4a55bf2: Veri oturumları için isteğe bağlı `veri_miktari` alanı, XLSX/PDF/ZIP/CSV başlık ve sütun
  önizleme API'si ve CSV/JSONL dışa aktarma maskeleme seçenekleri eklendi. Dışa aktarma şeması
  `1.2.0` sürümüne yükseltildi.

### Patch Changes

- Updated dependencies [4a55bf2]
  - @tabulith/record-schema@1.1.0

## 1.2.1

### Patch Changes

- PDF adaptörü başlığı sonraki sayfalara taşıyor, eksik hücreleri içeriğe göre hizalıyor ve
  bilgi/lejant satırlarını veri saymıyor. Yön sütunu boşsa tip kodundan yön çıkarılıyor.
  Bilirkişi operatör kod sözlüğü ve `turkcell-tr-pdf` profili eklendi.

## 1.2.0

### Minor Changes

- Fatal hata ve iptal durumlarında kısmi kaynak muhasebesi taşıyan `manifest` olayı
  eklendi. Bilinmeyen operatör profili artık `PROFILE_UNKNOWN` hatasıyla açıkça
  raporlanıyor. Başarısız veya iptal edilen işlerde kısmi manifest indirilebiliyor.

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@1.0.2

## 1.1.0

### Minor Changes

- c4cf92c: ZIP içindeki sıkıştırılmamış XLSX/PDF üyelerinin doğru tanınması, PDF şifreli bayrağının
  PDF.js metaverisinden üretilmesi, OCR sayfa denemelerinin sınırlandırılması, OCR varlık
  URL'lerinin aynı origin ile sınırlandırılması, MIME/dosya adı güvenlik uyarıları, kapsam
  eşiği ve yayın hattı düzeltmeleri.

### Patch Changes

- Updated dependencies [c4cf92c]
  - @tabulith/record-schema@1.0.1

## 1.0.0

### Major Changes

- Tabulith 1.0.0 kararlı SDK sürümü: yerel OCR adaptörü, PDF OCR yedeği, OCR dil paketi doğrulama akışı, genişletilmiş public API dokümantasyonu ve kararlı paket metadata’sı eklendi.

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@1.0.0

## 0.2.0

### Minor Changes

- XLSX/XLS, PDF metin ve ZIP adaptörleri eklendi; ortak tablo kaydı dönüşümü, arşiv kaynak
  konumu, şifreli PDF/ZIP akışı, genişletilmiş destek matrisi ve Chromium uçtan uca testi
  tamamlandı.

### Patch Changes

- Updated dependencies
  - @tabulith/record-schema@0.2.0
