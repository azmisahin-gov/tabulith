# Profiller ve Teknik Eşleme

Profil, kaynak sütunlarını ve kod sözlüğünü parser çekirdeğinden ayırır. Parser içine
operatör adı veya sütun sırası sabit kodlanmaz.

## Profil alanları

- `id`, `version`: küçük harfli kebab-case kimlik ve SemVer sürüm.
- `organizationLabel`: kaynak etiketi; marka iddiası değildir.
- `countryCode`: numara planı bağlamı (`TR`).
- `timezone`, `timezoneSource`: IANA saat dilimi ve kaynağı.
- `dateFormat`, `timeFormat`, `dateTimeFormat`: açık tarih biçimleri.
- `durationFormat`: `hh:mm:ss`, `mm:ss` veya `seconds`.
- `delimiter`, `encodings`: CSV ayırıcısı ve izin verilen kodlamalar.
- `headerRow`: başlık satırı (1 tabanlı) veya `null` (ilk 10 satırda aranır).
- `columns`: alan → alternatif başlık listesi. `dataVolume` veri oturumu miktarı sütununu
  temsil eder.
- `footerPatterns`: altbilgi/lejant başlangıçları.
- `dictionary`: sürümlü kod sözlüğü.
- `validFrom`, `validTo`: profilin geçerlilik tarih aralığı; bilinmiyorsa `null`.
- `testedFormats`: profille doğrulanmış girdi biçimleri.
- `worksheetLayout`: sayfa/çalışma sayfası düzeni açıklaması.
- `reportedCountScope`: kaynakta bildirilen sayının hangi satır kümesini kapsadığı.
- `goldenTestIds`: profile ait altın test örnek kimlikleri.

## Sözlük kuralı

Kaynak kod sözlüğü birinci önceliktir; sonra profil sözlüğü kullanılır. Hiçbiri yoksa tür ve
yön `bilinmiyor` olur ve kayıt `inceleme` durumuna ayrılır.

`MO`/`MT` tek başına abone hattını kanıtlamaz. Bu eşleme yalnız profil sözleşmesinde açıkça
tanımlandığı için kullanılır.

## Yayımlanan profil yok

3.0.0 sürümünde yayımlanan SDK hiçbir operatör veya genel profil içermez. Önceki
`telecom-tr-genel` profili de kaldırıldı; çünkü resmî kaynak dokümanla doğrulanmamıştı.

- `@tabulith/test-profile` **private** bir test fixture’ıdır; yayımlanmaz.
- Adaptör testleri ve geliştirici demosu bu test profilini kullanır.
- Ürün uygulamaları gerçek dosya işleme için doğrulanmış bir profil sağlamalıdır.
- Profil yoksa adaptörler `COLUMN_MAPPING_MISSING` hatası üretir; sahte başarı üretilmez.

## Operatör profili ekleme koşulu

1. Gerçek döküm ve yetkili kaynak doküman.
2. Sütun adları, tarih/saat biçimi ve kod sözlüğünün belgeyle doğrulanması.
3. Sentetik olmayan veri içermeyen test fixture’ı ve altın test.
4. Ayrı, yayımlanabilir profil paketi ve sürüm kaydı.

## Uygulama ve SDK kullanımı

SDK tüketicisi `OperatorProfile` nesnesini kendisi oluşturup `createRun({ profile })`
çağrısına verir. `findTelecomTrProfile` benzeri yerleşik bir kayıt defteri 3.0.0’da yoktur.
OCR ile üretilen metinlerde tip ve yön alanları yalnız seçili profilin sözlüğüyle kesinleşir.
Sözlükte bulunmayan veya OCR’da karışan kodlar `bilinmiyor` olur; kayıt inceleme durumuna
ayrılır.
