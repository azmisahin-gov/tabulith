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

Bu profil resmî bir operatör şartnamesi değildir. Yeni operatör profili eklenirken sütun
eşlemesi ve kod sözlüğü gerçek sentetik örnekle test edilmelidir.

## Operatör bazlı sentetik profiller

Aşağıdaki profiller operatör adı taşır ancak **resmî şartname değildir**. Her biri yalnız
kendi sentetik altın fixture'ı ile doğrulanmış örnek sütun eşlemesi ve kod sözlüğü içerir.
Gerçek operatör dökümü için kaynak dokümanı ve yetkili örnek ayrıca doğrulanmalıdır.

| Profil kimliği         | Sürüm | Tarih/saat biçimi      | Süre biçimi | Fixture                                               |
| ---------------------- | ----- | ---------------------- | ----------- | ----------------------------------------------------- |
| `vodafone-tr`          | 1.0.0 | `yyyy-MM-dd HH:mm:ss`  | `seconds`   | `fixtures/golden/operators/vodafone-tr.csv`           |
| `vodafone-tr-standart` | 1.0.0 | `dd/MM/yyyy HH:mm:ss`  | `seconds`   | `fixtures/golden/operators/vodafone-tr-standart.xlsx` |
| `turkcell-tr`          | 1.0.0 | `dd.MM.yyyy` + `HH:mm` | `mm:ss`     | `fixtures/golden/operators/turkcell-tr.csv`           |
| `turkcell-tr-pdf`      | 1.0.0 | `dd/MM/yyyy HH:mm:ss`  | `seconds`   | `fixtures/golden/operators/turkcell-tr-pdf.pdf`       |
| `turk-telekom-tr`      | 1.0.0 | `dd/MM/yyyy HH:mm:ss`  | `hh:mm:ss`  | `fixtures/golden/operators/turk-telekom-tr.csv`       |

Her fixture'ın beklenen kayıtları ve manifesti aynı dizindeki `.expected.json` dosyasındadır.
`pnpm test`, bu dosyaları birebir karşılaştırır; kayıt, uyarı, kaynak konumu veya sayım
bilgisi değişirse test kırılır.

`vodafone-tr-standart`, `Standart_Provisioning` sayfasındaki XLSX düzeni içindir: 1-2.
satırlar rapor metadata'sı, 3. satır başlık (`Sıra | Tip | Arayan | Aranan | Tarih-zaman |
Süre`), veri 4. satırdan başlar. `Tip` sözlüğü bilirkişi tarafından verilen operatör
kodlarını içerir; yön yalnız sözlükte açıkça belirtilen kodlarda kesinleşir, diğerleri
`bilinmiyor` ve `inceleme` üretir.

`turkcell-tr-pdf`, PDF metin tablosu düzeni içindir: başlık yalnız ilk sayfada olabilir,
`YÖNLENDİRME` çoğu satırda boştur. Adaptör başlığı sonraki sayfalara taşır, eksik hücreyi
içeriğe göre hizalar ve bilgi/lejant satırlarını veri saymaz. Taranmış sayfalar OCR
kullanılmadığında `PDF_NO_TEXT_LAYER` uyarısıyla atlanır.

## Uygulama ve SDK kullanımı

Web uygulamasında altı profil de seçilebilir. Seçilen profil kimliği worker'a iletilir ve
`findTelecomTrProfile()` ile çözülür; bilinmeyen kimlik `PROFILE_UNKNOWN` hatası üretir.
SDK tüketicileri tüm profillere `telecomTrProfiles` dizisi veya tek tek dışa aktarılan
profil sabitleriyle erişebilir. Operatör bazlı profiller sentetiktir; gerçek döküm için
kaynak dokümanıyla doğrulama gerekir.

Profil sürümü ile sözlük sürümü birlikte artırılır. Daha önce üretilen manifestten hangi
profil ve sözlük sürümünün kullanıldığı okunabilir.

OCR ile üretilen metinlerde tip ve yön alanları yalnız seçili profilin sözlüğüyle kesinleşir.
Sözlükte bulunmayan veya OCR'da karışan kodlar `bilinmiyor` olur; kayıt inceleme durumuna
ayrılır.
