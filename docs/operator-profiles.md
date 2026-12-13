# Operatör Profilleri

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
- `columns`: alan → alternatif başlık listesi.
- `footerPatterns`: altbilgi/lejant başlangıçları.
- `dictionary`: sürümlü kod sözlüğü.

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
- SES/SMS/MMS/VERİ ve MO/MT/GELEN/GİDEN kodları.

Bu profil resmî bir operatör şartnamesi değildir. Yeni operatör profili eklenirken sütun
eşlemesi ve kod sözlüğü gerçek sentetik örnekle test edilmelidir.

OCR ile üretilen metinlerde tip ve yön alanları yalnız bu profilin sözlüğüyle kesinleşir.
Sözlükte bulunmayan veya OCR'da karışan kodlar `bilinmiyor` olur; kayıt inceleme durumuna
ayrılır.
