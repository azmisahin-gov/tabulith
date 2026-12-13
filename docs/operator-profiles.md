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

## Tanımlı profiller

| Profil             | Durum       | Kapsam                                    |
| ------------------ | ----------- | ----------------------------------------- |
| `telecom-tr-genel` | Doğrulanmış | Sentetik CSV altın testi                  |
| `turkcell-tr`      | Deneysel    | Turkcell başlıkları; gerçek örnek yok     |
| `turk-telekom-tr`  | Deneysel    | Türk Telekom başlıkları; gerçek örnek yok |
| `vodafone-tr`      | Deneysel    | Vodafone başlıkları; gerçek örnek yok     |
| `telsim-tr`        | Deneysel    | Tarihsel Telsim profili; gerçek örnek yok |
| `bimcell-tr`       | Deneysel    | Bimcell başlıkları; gerçek örnek yok      |
| `pttcell-tr`       | Deneysel    | PTT Cell başlıkları; gerçek örnek yok     |

Deneysel profiller `PROFILE_UNVERIFIED` uyarısı üretir ve kayıtları `inceleme` durumuna ayırır.
Gerçek operatör dosyası olmadan “doğrulanmış” olarak işaretlenemez.

### Turkcell Big Data Hackathon biçimi

Turkcell'in resmî `Turkcell/Bigdatahackathon` deposundaki README, çağrı verisi için şu
pipe-delimited kolonları belgeliyor:

```text
START_TIME|END_TIME|CALLED_NO|CALLING_NO|TERMINATION_CAUSE_ID|CONVERSATION_TIME
```

- `START_TIME`: `yyyy-MM-dd HH:mm:ss.SSS`
- `CALLING_NO` / `CALLED_NO`: abone kimliği; telefon numarası değildir
- `CONVERSATION_TIME`: saniye, ondalık ayırıcı virgül olabilir (`12,5`)

`turkcell-tr-hackathon` profili bu biçimi okur. Kesirli saniye en yakın tam saniyeye
yuvarlanır ve `DURATION_ROUNDED` uyarısı üretilir; ham değer korunur. Abone kimlikleri
E.164'e dönüştürülmez. Kaynak: https://github.com/Turkcell/Bigdatahackathon

## `telecom-tr-genel`

Genel Türk telekom profili şunları tanımlar:

- `Europe/Istanbul`, profil kaynaklı saat dilimi.
- `dd.MM.yyyy`, `HH:mm:ss`, `dd.MM.yyyy HH:mm:ss`.
- `hh:mm:ss` süre biçimi.
- Türkçe ve ASCII sütun başlığı alternatifleri.
- SES/SMS/MMS/VERİ ve MO/MT/GELEN/GİDEN kodları.

Bu profil resmî bir operatör şartnamesi değildir. Yeni operatör profili eklenirken sütun
eşlemesi ve kod sözlüğü gerçek sentetik örnekle test edilmelidir.
