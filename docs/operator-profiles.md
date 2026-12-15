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

## Yayımlanan profil: Turkcell PDF

3.1.0 sürümünde tek yayımlanabilir profil eklendi: `@tabulith/profile-turkcell-tr`.

Profil, metin katmanlı ve şifresiz bir Turkcell PDF dökümünün **yapı raporundan**
(rapor sürümü 1.0.0) üretildi. Yapı raporu ham değer içermez.

| Alan                                           | Durum      | Dayanak                                                             |
| ---------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| `dateFormat` / `timeFormat` / `dateTimeFormat` | Doğrulandı | Rapordaki `##/##/#### ##:##:##` deseni                              |
| `worksheetLayout`                              | Doğrulandı | 37 sayfa, metin katmanı, başlık yalnız ilk sayfada                  |
| Başlık tekrarı davranışı                       | Doğrulandı | `baslik_tekrari: false`; başlık sayfalar arasında taşınır           |
| `footerPatterns`                               | Doğrulandı | `Zaman Dilimi:`, `(Gün/Ay/Yıl ...)`, `BU ARAMA SONUCUNDA ...`       |
| `reportedCountScope`                           | Doğrulandı | Raporda okunabilir toplam satırı yok                                |
| `columns`                                      | **Geçici** | Rapor sütun başlığı metni içermez, yalnız x konumu içerir           |
| `dictionary`                                   | **Geçici** | Rapor sayısal kodları süre/other sayılardan ayırmaz                 |
| `durationFormat`                               | **Geçici** | Sayısal hücrelerden `seconds` çıkarımı                              |
| `timezone`                                     | **Geçici** | `Zaman Dilimi:` değeri raporda maskeli; `Europe/Istanbul` varsayımı |

Geçici alanlar `turkcellTrPdfVerification` nesnesinde makine tarafından okunabilir biçimde
işaretlidir. Tüketici uygulama bu ayrımı kullanıcıya görünür biçimde bildirmelidir.

Sayısal tür/yön kodları bilinçli olarak eşlenmez. Bu nedenle Turkcell PDF işlerinde tür ve
yön `bilinmiyor` olur, saat dilimi profilden varsayılır ve bütün kayıtlar `inceleme`
durumuna ayrılır. Bu davranış yanlış sınıflandırma üretmemek için seçilmiştir.

`@tabulith/test-profile` **private** bir test fixture’ıdır; yayımlanmaz. Adaptör testleri ve
geliştirici demosu bu test profilini kullanır. Profil yoksa adaptörler
`COLUMN_MAPPING_MISSING` hatası üretir; sahte başarı üretilmez.

## Operatör profili ekleme koşulu

1. Gerçek döküm ve yetkili kaynak doküman (veya ham değer içermeyen yapı raporu).
2. Sütun adları, tarih/saat biçimi ve kod sözlüğünün belgeyle doğrulanması.
   Yapı raporu sütun başlığı metnini ve kod lejantını içermiyorsa profil yalnız
   **yapı düzeyinde** doğrulanmış sayılır ve geçici alanlar işaretlenir.
3. Ham değer içermeyen sentetik test fixture’ı ve altın test.
4. Ayrı, yayımlanabilir profil paketi ve sürüm kaydı.

## Uygulama ve SDK kullanımı

SDK tüketicisi `OperatorProfile` nesnesini kendisi oluşturup `createRun({ profile })`
çağrısına verir. 3.1.0’da yerleşik kayıt defteri yalnız `findTurkcellTrPdfProfile` ile
Turkcell PDF profilini çözer; başka operatör veya genel profil yoktur.
OCR ile üretilen metinlerde tip ve yön alanları yalnız seçili profilin sözlüğüyle kesinleşir.
Sözlükte bulunmayan veya OCR’da karışan kodlar `bilinmiyor` olur; kayıt inceleme durumuna
ayrılır.
