# @tabulith/record-schema

## 1.6.0

### Minor Changes

- `ROW_FRAGMENT_UNCERTAIN` uyarı kodu katalogdan kaldırıldı. Sayfa sınırında birleştirilemeyen
  parça için tek kod `PAGE_BOUNDARY_FRAGMENT` kullanılır; bu kod kaydı incelemeye alır ve
  engelleyicidir.

## 1.3.1

### Patch Changes

- `TIMEZONE_USER_CONFIRMED` uyarı kodu eklendi ve `NON_BLOCKING_WARNING_CODES` içinde yer alır.
  Kaynakta saat dilimi yokken kullanıcının açık teyidi kaydı incelemeye almaz.
- `TIMEZONE_ASSUMED` açıklaması yalnız profil varsayımını anlatacak biçimde daraltıldı.

## 1.3.0

### Minor Changes

- `PHONE_INTERNATIONAL` uyarı kodu eklendi; `NON_BLOCKING_WARNING_CODES` içinde yer alır.

## 1.2.0

### Minor Changes

- `PHONE_SERVICE_NUMBER` uyarı kodu ve `NON_BLOCKING_WARNING_CODES` / `isBlockingWarning`
  yardımcıları eklendi. Kısa kod ve 444/850 servis numarası kaydı incelemeye almaz.

## 1.1.0

### Minor Changes

- 4a55bf2: Veri oturumları için isteğe bağlı `veri_miktari` alanı, XLSX/PDF/ZIP/CSV başlık ve sütun
  önizleme API'si ve CSV/JSONL dışa aktarma maskeleme seçenekleri eklendi. Dışa aktarma şeması
  `1.2.0` sürümüne yükseltildi.

## 1.0.2

### Patch Changes

- Fatal hata ve iptal durumlarında kısmi kaynak muhasebesi taşıyan `manifest` olayı
  eklendi. Bilinmeyen operatör profili artık `PROFILE_UNKNOWN` hatasıyla açıkça
  raporlanıyor. Başarısız veya iptal edilen işlerde kısmi manifest indirilebiliyor.

## 1.0.1

### Patch Changes

- c4cf92c: ZIP içindeki sıkıştırılmamış XLSX/PDF üyelerinin doğru tanınması, PDF şifreli bayrağının
  PDF.js metaverisinden üretilmesi, OCR sayfa denemelerinin sınırlandırılması, OCR varlık
  URL'lerinin aynı origin ile sınırlandırılması, MIME/dosya adı güvenlik uyarıları, kapsam
  eşiği ve yayın hattı düzeltmeleri.

## 1.0.0

### Major Changes

- Tabulith 1.0.0 kararlı SDK sürümü: yerel OCR adaptörü, PDF OCR yedeği, OCR dil paketi doğrulama akışı, genişletilmiş public API dokümantasyonu ve kararlı paket metadata’sı eklendi.

## 0.2.0

### Minor Changes

- XLSX/XLS, PDF metin ve ZIP adaptörleri eklendi; ortak tablo kaydı dönüşümü, arşiv kaynak
  konumu, şifreli PDF/ZIP akışı, genişletilmiş destek matrisi ve Chromium uçtan uca testi
  tamamlandı.
