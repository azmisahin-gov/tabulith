# Desteklenen Biçimler

| Girdi                 | Durum          | Test durumu                                                     |
| --------------------- | -------------- | --------------------------------------------------------------- |
| `.csv`                | Destekleniyor  | Altın test, birim testi ve Chromium uçtan uca testi geçti       |
| `.xlsx`               | Destekleniyor  | Altın test, birim testi ve Chromium uçtan uca testi geçti       |
| `.xls` / BIFF8        | Destekleniyor  | BIFF8 altın testi ve Chromium uçtan uca testi geçti             |
| Metin tabanlı `.pdf`  | Destekleniyor  | Koordinat/satır testi ve Chromium uçtan uca testi geçti         |
| Taranmış `.pdf` / OCR | Destekleniyor  | Gerçek Tesseract.js testi, Chromium uçtan uca ve çevrimdışı OCR |
| `.zip`                | Destekleniyor  | Üye, kota, yol kaçışı ve iç içe arşiv testleri geçti            |
| Şifreli `.zip`        | Destekleniyor  | ZipCrypto ve AES doğru/yanlış parola testleri geçti             |
| Şifreli `.pdf`        | Destekleniyor  | PDF.js parola testi; doğru, yanlış ve eksik parola              |
| Şifreli `.xlsx`       | Destekleniyor  | Altın test, birim testi ve Chromium uçtan uca testi geçti       |
| Şifreli `.xls`        | Desteklenmiyor | `FILEPASS` algılanır ve `ENCRYPTION_UNSUPPORTED` üretir         |

Bir biçim ancak gerçek örnek dosya, beklenen kayıt ve tarayıcı testi varsa “destekleniyor”
olarak işaretlenir. Uygulama içi destek matrisi bu dosyayla aynı olmalıdır.

## CSV kapsamı

- UTF-8 BOM, katı UTF-8 ve profilde izin verilen Windows-1254 yedeği.
- Virgül, noktalı virgül, sekme ve pipe adayları.
- Tırnaklı alan, kaçışlı tırnak ve hücre içi satır sonu.
- Mantıksal kayıt numarası ile fiziksel satır aralığı ayrımı.
- Baştaki sıfırlar korunur; sayısal dönüşüm yapılmaz.
- Belirsiz ayırıcıda `DELIMITER_AMBIGUOUS` hatası; tahmin yok.

## XLSX/XLS kapsamı

- Tüm çalışma sayfaları; gizli sayfa `SHEET_HIDDEN` uyarısıyla işlenir.
- Formül metni ve dosyada kayıtlı önbellek değeri ayrı tutulur; formül çalıştırılmaz.
- Önbellek değeri yoksa `FORMULA_CACHE_MISSING`.
- Birleşik hücrelerde yalnız sol üst hücre değeri kabul edilir.
- Sayı biçiminin gösterdiği baştaki sıfır kaybı `POSSIBLE_LEADING_ZERO_LOSS` ile işaretlenir.
- Makrolar, harici bağlantılar ve gömülü nesneler çalıştırılmaz.
- BIFF8 okunur; desteklenmeyen BIFF/şifreleme kombinasyonu açık hata üretir.
- BIFF `FILEPASS` kaydı dosya okunmadan önce algılanır. Parola verilse de verilmese de
  `ENCRYPTION_UNSUPPORTED` üretilir; doğru parola "parola yanlış" gibi gösterilmez.

## Şifreli XLSX/OOXML kapsamı

- OLE/CFB kapsayıcısındaki `EncryptionInfo` ve `EncryptedPackage` akışları birlikte okunur.
- Agile şifrelemede dosyanın kendi parametreleri kullanılır: AES-CBC, SHA-1/SHA-256/SHA-384/SHA-512 ve dosyada bildirilen spin sayısı. Her dosyada AES-256 + SHA-512 varsayılmaz.
- Standard şifrelemede AES-128 + SHA-1 kombinasyonu desteklenir; diğer algoritmalar `ENCRYPTION_UNSUPPORTED` üretir.
- CryptoAPI/RC4 ve BIFF `FILEPASS` şifrelemesi bu sürümde desteklenmez. BIFF `FILEPASS`
  dosyası `ENCRYPTION_UNSUPPORTED` ile reddedilir; şifresiz `.xlsx` kopyası gerekir.
- Parola yalnız işlem anında kullanılır; log, manifest, çıktı ve depolamaya yazılmaz.
- Eksik parola `PASSWORD_REQUIRED`, yanlış parola `WRONG_PASSWORD`, desteklenmeyen algoritma `ENCRYPTION_UNSUPPORTED` üretir. Parola kırma denenmez.
- Şifre çözme bellek içinde yapılır; düz kopya diske yazılmaz.
- Kullanılan kütüphaneler `@noble/ciphers` ve `@noble/hashes` (MIT, denetlenmiş) olup yalnız yerel çalışır.
- Altın fixture'lar `fixtures/golden/xlsx/sifreli-agile.xlsx` ve `fixtures/golden/xlsx/sifreli-standard.xlsx` dosyalarıdır; sentetik parola testlerde açıkça tanımlıdır.
- Chromium uçtan uca testi Agile ve Standard şifreli XLSX dosyalarını kapsar.

## PDF metin kapsamı

- PDF.js metin katmanından kelime ve koordinat çıkarımı.
- `kaynak_dosya.sifreli` bilgisi PDF.js metaverisindeki gerçek `EncryptFilterName`
  değerinden üretilir; kullanıcının parola girmesi veya ham dosyada `/Encrypt` metni
  bulunması tek başına şifreli kabul edilmez.
- Font yüksekliği ve dikey yakınlığa göre satır gruplama.
- Profil sözcükleriyle başlık doğrulama; başlık yoksa `NOT_A_TABLE`.
- Sayfa bazlı kaynak birimi ve `sinir_kutusu_pt`.
- Sayfa numarası/altbilgi atlama; sayfa sonunda birleştirme yapılmaz.
- Sayfa başlığı yalnız ilk sayfada yer alıyorsa sonraki sayfalara taşınır; başlık hiç
  bulunamazsa sayfa `NOT_A_TABLE` uyarısıyla atlanır.
- `YÖNLENDİRME` gibi boş bırakılan sütunlarda eksik hücre, tarih/numara/süre içeriğine göre
  hizalanır.
- Bilgi, lejant ve sayfa altbilgisi satırları veri sayılmaz.
- Metin katmanı olmayan sayfa `PDF_NO_TEXT_LAYER` uyarısıyla atlanır.
- Döndürülmüş sayfa `PDF_ROTATED_PAGE` uyarısıyla ham sayfa uzayında yorumlanır.

## OCR kapsamı

- OCR yalnız metin katmanı yetersiz PDF sayfalarında çalışır; metin varsa OCR denenmez.
- Tesseract.js motoru, worker'ı ve WASM dosyaları aynı origin'den yüklenir.
- `tur` ve `eng` dil paketleri kullanıcı onayıyla indirilir; SHA-256 ve boyut doğrulanır.
- Dil paketleri ve WASM dosyaları ana uygulama precache listesine alınmaz.
- OCR kayıtları `inceleme` durumundadır; düşük güven `OCR_LOW_CONFIDENCE` uyarısı üretir.
- Manifest `calisma_ortami.ocr_motoru`, `ocr_motor_surumu`, `ocr_dilleri` alanlarını ve
  `kaynak_birimleri[].ocr_kullanildi` işaretini taşır.
- OCR görüntüsü, metni veya dil paketi hiçbir bulut OCR servisine gönderilmez.
- Şifreli PDF içindeki taranmış sayfalar parola çözüldükten sonra OCR'a verilebilir.

## ZIP kapsamı

- CSV, XLSX, XLS ve PDF üyeleri ilgili adaptöre devredilir. Üye türü, ZIP merkezi
  dizinindeki girdi adları ve adaptör imzalarıyla belirlenir; üye içeriğinde geçen metinler
  tek başına tür kanıtı sayılmaz.
- Üye yolu kaçışı (`..`, mutlak yol, sürücü harfi, ters bölü) reddedilir.
- Üye sayısı, üye boyutu, toplam boyut, sıkıştırma oranı ve iç içe derinlik sınırlanır.
- ZipCrypto ve AES parola doğrulaması yapılır; yanlış parola kırılmaz.
- Desteklenmeyen üye `ARCHIVE_MEMBER_UNSUPPORTED` ile raporlanır; iş kısmi başarı olur.
- Sıkıştırılmamış (store) ve sıkıştırılmış (deflate) XLSX/PDF üyeleri birim testleriyle;
  CSV, XLSX ve PDF üyeleri birlikte Chromium uçtan uca testiyle doğrulanır.

## Başlık önizlemesi

- CSV, XLSX/XLS, PDF ve ZIP için `parser.preview()` tam kayıt üretmeden başlık hücrelerini,
  eşleşen profil alanlarını, belirsiz alanları ve eşleşmeyen sütunları döndürür.
- ZIP önizlemesi üyeleri iç adaptörlere devreder; birim türü `arsiv_uyesi` olur.
- Önizleme `maxUnits`, `maxRows` ve `maxColumns` ile sınırlanır; sınır aşılırsa `truncated`
  `true` olur.
- Başlık bulunamazsa `HEADER_NOT_FOUND`, belirsizse `HEADER_AMBIGUOUS` uyarı kodu döner.
- Önizleme kayıt muhasebesi veya manifest üretmez.

## Tarayıcı uyumluluğu

Otomatik uçtan uca test Chromium üzerinde çalışır. Chrome, Edge, Firefox, Safari, Android
Chrome ve iOS Safari gerçek cihaz matrisi henüz çalıştırılmamıştır. Ayrıntı:
[browser-support.md](browser-support.md).
