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

## Yayımlanan profil: Turkcell PDF (tam doğrulandı)

3.1.0 sürümünde eklenen `@tabulith/profile-turkcell-tr`, 1.1.0 sürümünde **tam doğrulandı**.
Profil, metin katmanlı ve şifresiz bir Turkcell PDF dökümünün yapı raporundan (rapor sürümü
1.0.0) ve belgenin kendi başlık satırı ile TİP kod lejantından üretildi. Paket ham değer
içermez; kaynakta bildirilen kayıt sayısı da pakete yazılmaz, yalnız okunacak etiket taşınır.

| Alan                                           | Durum      | Dayanak                                                                    |
| ---------------------------------------------- | ---------- | -------------------------------------------------------------------------- |
| `dateFormat` / `timeFormat` / `dateTimeFormat` | Doğrulandı | Rapordaki `##/##/#### ##:##:##` deseni                                     |
| `worksheetLayout`                              | Doğrulandı | 37 sayfa, metin katmanı, başlık yalnız ilk sayfada                         |
| Başlık tekrarı davranışı                       | Doğrulandı | `baslik_tekrari: false`; başlık sayfalar arasında taşınır                  |
| `footerPatterns`                               | Doğrulandı | `Zaman Dilimi:`, `(Gün/Ay/Yıl ...)`, `BU ARAMA SONUCUNDA ...`              |
| `reportedCountScope`                           | Doğrulandı | Bildirilen toplam, kabul edilen + inceleme kayıtlarını kapsar              |
| `columns`                                      | Doğrulandı | Belgenin başlık satırı: TİP, ARAYAN, ARANAN, YÖNLENDİRME, TARİH/SAAT, SÜRE |
| `dictionary`                                   | Doğrulandı | Belgenin TİP kod lejantı (40 kod; 10–138 ve MMS 50–55)                     |
| `durationFormat`                               | Doğrulandı | SÜRE sütunu saniye cinsinden tamsayı                                       |
| `timezone`                                     | Doğrulandı | Belge `Zaman Dilimi: Europe/Istanbul` satırını bildirir                    |

`turkcellTrPdfVerification.level = "full"` ve `provisional` listesi boştur.

Yön yalnız TİP kodu açıklamasında açıkça geçiyorsa atanır: "Arama" → giden, "Aranma" →
gelen, "yönlendirme" → yönlendirilen. `YÖNLENDİRME` sütunu belgede tamamen boştur; boş hücre
kaydırmaya yol açmaz.

Ek olarak `10` (Telefon) ve `90` (SMS) kodları **giden** olarak eşlendi: bu döküm türünde
`ARAYAN` her satırda sorgulanan MSISDN'dir ve belge sahibi tüm kayıtların giden olduğunu teyit
etmiştir. Eş kodlar `30` ve `80` yönsüz bırakıldı; bir dökümde görülürlerse yön `bilinmiyor`
kalır ve kayıt `inceleme` durumuna ayrılır. Diğer yönsüz kodlarda (ör. `50–55`) da davranış
aynıdır; bu bir hata değil, doğru davranıştır.

`reportedCountLabel` ile `Tespit edilen kayıt sayısı` satırı okunur. Satır veri sayılmaz ve
manifest `sayim_mutabakati` değeri kabul edilen + inceleme toplamıyla karşılaştırılır.

`@tabulith/test-profile` **private** bir test fixture’ıdır; yayımlanmaz. Adaptör testleri ve
geliştirici demosu bu test profilini kullanır. Profil yoksa adaptörler
`COLUMN_MAPPING_MISSING` hatası üretir; sahte başarı üretilmez.

## Yayımlanan profil: Vodafone TR XLSX (tam doğrulandı)

`@tabulith/profile-vodafone-tr` 1.1.1, şifreli bir Vodafone XLSX dökümünün **şifresiz yerel
kopyasından** üretilen yapı raporundan (rapor sürümü 1.0.0) ve belge sahibinin verdiği TİP kod
lejantı, süre biçimi, tarih sırası ve saat dilimi teyidinden türetildi. Profil
`level: "full"` düzeyinde yayımlandı; `provisional` listesinde yalnız `reportedCountLabel`
kalır.

| Alan                                           | Durum      | Dayanak                                                                    |
| ---------------------------------------------- | ---------- | -------------------------------------------------------------------------- |
| `columns`                                      | Doğrulandı | Rapor başlıkları: Sıra, Tip, Arayan, Aranan, Tarih-zaman, Süre             |
| `headerRow`                                    | Doğrulandı | Başlık 3. satır; 1-2. satırlar metadata ve birleşik hücre                  |
| `dateFormat` / `timeFormat` / `dateTimeFormat` | Doğrulandı | `dd/MM/yyyy HH:mm:ss`; gün/ay/yıl sırası teyit edildi                      |
| `durationFormat`                               | Doğrulandı | `Süre` sütunu tamsayı saniye → `"seconds"`                                 |
| `dictionary`                                   | Doğrulandı | Lejant: `01` ses/giden, `31` SMS/giden                                     |
| `footerPatterns`                               | Doğrulandı | `01:VODAFONE ÇIKIŞLI ARAMA`, `31:VODAFONE ÇIKIŞLI SMS` lejant satırları    |
| `timezone`                                     | Doğrulandı | Belgede satır yok; kullanıcı Europe/Istanbul teyidi (`"user"`, bilgi kodu) |
| `worksheetLayout`                              | Doğrulandı | Tek çalışma sayfası, `A1:F5259`, veri 4. satırdan başlar                   |
| `reportedCountScope`                           | Doğrulandı | Belgede bildirilen sayı satırı yok; karşılaştırma yapılmaz                 |
| `testedFormats`                                | Doğrulandı | Yalnız `.xlsx` (şifresiz ve OOXML Agile şifreli) test edildi               |
| `reportedCountLabel`                           | Geçici     | Bildirilen kayıt sayısı satırı belgede yok                                 |

`vodafoneTrXlsxVerification.level = "full"` ve `provisional` listesi yalnız
`reportedCountLabel` alanını içerir. `01` ve `31` kodları ses/SMS ve giden olarak eşlenir;
lejantta bulunmayan kodlar (ör. `99`) tür ve yön `bilinmiyor` olarak `inceleme` durumuna
ayrılır, kod uydurulmaz. Süre tamsayı saniye olarak okunur. Saat dilimi belgede olmadığı ve
kullanıcı teyidi kullanıldığı için kayıtlar engelleyici olmayan `TIMEZONE_USER_CONFIRMED` bilgi
kodunu taşır; doğru sınıflandırılan kayıtlar `sorunsuz` kalır. Profil varsayımı
(`timezoneSource: "profile"`) kullanılsaydı `TIMEZONE_ASSUMED` üretilir ve kayıt `inceleme`
durumuna ayrılırdı. Bildirilen toplam satırı olmadığı için `sayim_mutabakati` değeri
`karsilastirilamiyor` olur.

Şifreleme: belge `.xlsx` (OOXML) olduğu için Agile ve Standard şifreleme desteklenen
kapsamdadır ve adaptör testleri bunu kapsar. Eski `.xls` + BIFF `FILEPASS` biçimi
desteklenmez; adaptör bu dosyayı `ENCRYPTION_UNSUPPORTED` ile açıkça reddeder.

## Operatör profili ekleme koşulu

1. Gerçek döküm ve yetkili kaynak doküman (veya ham değer içermeyen yapı raporu).
2. Sütun adları, tarih/saat biçimi ve kod sözlüğünün belgeyle doğrulanması.
   Yapı raporu sütun başlığı metnini ve kod lejantını içermiyorsa profil yalnız
   **yapı düzeyinde** doğrulanmış sayılır ve geçici alanlar işaretlenir.
3. Ham değer içermeyen sentetik test fixture’ı ve altın test.
4. Ayrı, yayımlanabilir profil paketi ve sürüm kaydı.

## Uygulama ve SDK kullanımı

SDK tüketicisi `OperatorProfile` nesnesini kendisi oluşturup `createRun({ profile })`
çağrısına verir. 3.7.0 ile iki yayımlanmış profil paketi vardır:
`findTurkcellTrPdfProfile` (Turkcell PDF, tam doğrulandı) ve `findVodafoneTrXlsxProfile`
(Vodafone TR XLSX, tam doğrulandı). Genel veya operatör dışı profil yoktur; motor içinde
operatöre özel kod bulunmaz. Tüketici, seçili profilin `testedFormats` listesine bakarak
dosya biçiminin profil tarafından desteklenip desteklenmediğini denetlemelidir.
OCR ile üretilen metinlerde tip ve yön alanları yalnız seçili profilin sözlüğüyle kesinleşir.
Sözlükte bulunmayan veya OCR’da karışan kodlar `bilinmiyor` olur; kayıt inceleme durumuna
ayrılır.
