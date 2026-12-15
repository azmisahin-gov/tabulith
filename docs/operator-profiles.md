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

## `telecom-tr-genel`

Genel Türk telekom profili şunları tanımlar:

- `Europe/Istanbul`, profil kaynaklı saat dilimi.
- `dd.MM.yyyy`, `HH:mm:ss`, `dd.MM.yyyy HH:mm:ss`.
- `hh:mm:ss` süre biçimi.
- Türkçe ve ASCII sütun başlığı alternatifleri.
- `veri miktarı`, `veri hacmi`, `tüketim` ve birimli varyantları `dataVolume` alanına eşler.
- SES/SMS/MMS/VERİ ve MO/MT/GELEN/GİDEN kodları.

Bu profil resmî bir operatör şartnamesi değildir. Sütun eşlemesi ve kod sözlüğü gerçek
kaynak dokümanla doğrulanmalıdır.

## Operatör profilleri neden kaldırıldı?

2.0.0 sürümünde operatör adı taşıyan profiller kaldırıldı:

- `vodafone-tr`
- `vodafone-tr-standart`
- `turkcell-tr`
- `turkcell-tr-pdf`
- `turk-telekom-tr`

Bu profiller resmî operatör şartnamesi değildi; yalnız sentetik fixture ile doğrulanmış
örnek eşlemelerdi. Gerçek kaynak dokümanla doğrulanmadıkları için ürün ve SDK yüzeyinde
tutulmaları doğrulanmış operatör desteği izlenimi veriyordu.

Yeni operatör profili ekleme koşulu:

1. Gerçek döküm ve yetkili kaynak doküman.
2. Sütun adları, tarih/saat biçimi ve kod sözlüğünün belgeyle doğrulanması.
3. Sentetik olmayan veri içermeyen test fixture'ı ve altın test.
4. Sürüm ve değişiklik kaydı.

## Uygulama ve SDK kullanımı

Web uygulaması ve SDK tüketicileri `telecomTrProfiles` dizisinde yalnız genel teknik eşlemeyi
bulur. Seçilen profil kimliği worker'a iletilir ve `findTelecomTrProfile()` ile çözülür;
bilinmeyen kimlik `PROFILE_UNKNOWN` hatası üretir.

OCR ile üretilen metinlerde tip ve yön alanları yalnız seçili profilin sözlüğüyle kesinleşir.
Sözlükte bulunmayan veya OCR'da karışan kodlar `bilinmiyor` olur; kayıt inceleme durumuna
ayrılır.
