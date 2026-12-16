# SDK API Referansı

Tabulith SDK'sı, ayrıştırma çekirdeğini React, DOM ve PWA kabuğundan bağımsız paketler
olarak sunar. Paketler yalnız npm üzerinden kurulabilir; tarayıcıya özgü dosya seçimi ve
worker kodu uygulama katmanında kalır.

## Paketler

| Paket                           | Görev                                                             |
| ------------------------------- | ----------------------------------------------------------------- |
| `@tabulith/record-schema`       | İç kayıt modeli, Türkçe dışa aktarma modeli, katalog ve doğrulama |
| `@tabulith/parser-core`         | Adaptör kaydı, olay akışı, iptal, limitler, muhasebe ve manifest  |
| `@tabulith/adapter-csv`         | CSV kodlama, ayırıcı ve mantıksal satır ayrıştırma                |
| `@tabulith/adapter-xlsx`        | XLSX ve XLS (BIFF8) salt okunur çalışma sayfası erişimi           |
| `@tabulith/adapter-pdf`         | PDF.js metin katmanı, koordinat, satır grubu ve OCR yedeği        |
| `@tabulith/adapter-ocr`         | Tesseract.js motoru, dil paketi manifesti ve SHA-256 doğrulaması  |
| `@tabulith/adapter-zip`         | Güvenli ZIP açma, kota, ZipCrypto/AES ve üye adaptör devri        |
| `@tabulith/profile-turkcell-tr` | Turkcell PDF profili; tam doğrulandı                              |
| `@tabulith/profile-vodafone-tr` | Vodafone TR XLSX profili; tam doğrulandı                          |
| `@tabulith/validation`          | Kayıt, manifest, sayım ve muhasebe doğrulaması                    |
| `@tabulith/export-jsonl`        | Türkçe alan adlarıyla UTF-8 JSONL                                 |
| `@tabulith/export-csv`          | Türkçe sütun başlıklarıyla güvenli CSV                            |
| `@tabulith/worker-protocol`     | UI ↔ Web Worker mesaj sözleşmesi                                  |

## Kurulum

```bash
pnpm add @tabulith/record-schema @tabulith/parser-core @tabulith/adapter-csv \
  @tabulith/profile-turkcell-tr @tabulith/export-jsonl @tabulith/validation
```

Çalışan bir örnek `examples/sdk-kullanim/index.mjs` altındadır. Örnek, yayımlanmış paket
sürümleriyle ayrı bir projede çalıştırılmayı doğrular.

## Ayrıştırma

```ts
import { bytesInputSource, createParser } from "@tabulith/parser-core";
import { csvAdapter } from "@tabulith/adapter-csv";
import { turkcellTrPdfProfile } from "@tabulith/profile-turkcell-tr";
import { toExportRecord } from "@tabulith/record-schema";

const parser = createParser({ adapters: [csvAdapter] });
const run = await parser.createRun({
  input: bytesInputSource("kayitlar.csv", bytes),
  profile: telecomTrProfile,
  appVersion: "1.0.0",
});

for await (const event of run.events()) {
  switch (event.type) {
    case "record":
      console.log(toExportRecord(event.record));
      break;
    case "progress":
      console.log(event.progress.processedUnits, event.progress.totalUnits);
      break;
    case "warning":
    case "error":
      console.warn(event.code, event.message);
      break;
    case "complete":
      console.log(event.manifest.ozet);
      break;
  }
}
```

### Olaylar

- `record`: İç modelde tek kayıt (`InternalRecord`). Dışa aktarmak için `toExportRecord()`
  kullanılmalıdır; alan çevirisi başka yerde yapılmaz.
- `progress`: Aşama, işlenen kaynak birimi ve bayt bilgisi.
- `warning`: Türkçe açıklamalı uyarı kodu; kayıt `inceleme` durumuna ayrılabilir.
- `error`: Açık hata. `fatal: true` ise iş tamamlanmış sayılmaz.
- `complete`: Başarılı işin Türkçe manifesti ve özeti.
- `manifest`: İş fatal hatayla veya iptalle bittiğinde kısmi kaynak muhasebesini ve
  hataları taşıyan manifest. Başarılı işlerde üretilmez; `complete` yerine geçmez.

`createRun` seçenekleri: `input`, `profile`, `limits`, `signal`, `adapters`, `password`,
`mimeType`, `appVersion`, `jobId`, `now`. `mimeType` yalnız `MIME_MISMATCH` uyarısı için
ipucu olarak kullanılır; güvenlik doğrulamasının tek dayanağı değildir. `appVersion`
verilmezse `DEFAULT_APP_VERSION` kullanılır. Şema sürümü, manifest sürümü, parser sürümü,
paket sürümü ve uygulama sürümü ayrı kavramlardır; manifestte `sema_surumu`,
`bildirim_surumu`, `ayristirici_surumu` ve `uygulama_surumu` ayrı alanlardır.

### İptal ve limitler

`AbortSignal` verildiğinde iş `CANCELLED` hatasıyla biter. Varsayılan limitler
`DEFAULT_LIMITS` içindedir; dosya, arşiv, PDF sayfası, Excel satırı, kayıt, süre ve OCR
piksel sınırları `limits` ile daraltılabilir. Bu değerler test edilmiş üst sınır olarak
duyurulmaz.

### Başlık ve sütun önizleme

`parser.preview()` tam kayıt üretmeden kaynak birimlerinin başlık hücrelerini ve profil
eşlemesini döndürür. CSV, XLSX/XLS, PDF ve ZIP adaptörlerinde desteklenir.

```ts
const preview = await parser.preview({
  input: bytesInputSource("kayitlar.xlsx", bytes),
  profile: telecomTrProfile,
  maxUnits: 5,
  maxRows: 20,
  maxColumns: 50,
});

for (const unit of preview.units) {
  console.log(unit.kind, unit.name, unit.headerRowIndex, unit.headers);
  console.log(unit.matchedFields, unit.unmatchedColumns, unit.ambiguousFields);
}
```

- `headerRowIndex` kaynak birimi içinde 1 tabanlıdır; başlık bulunamazsa `null` olur.
- `columns[]` her başlık hücresi için `header`, `field` ve `ambiguous` taşır.
- `matchedFields`, `ambiguousFields` ve `unmatchedColumns` profil eşlemesini özetler.
- `truncated`, `maxUnits`/`maxRows`/`maxColumns` sınırı nedeniyle önizlemenin kısaldığını
  belirtir.
- Başlık bulunamazsa `HEADER_NOT_FOUND`, belirsizse `HEADER_AMBIGUOUS` uyarı kodu döner.
- Önizleme yalnız başlığı okur; kayıt sayımı veya tam ayrıştırma yapmaz. Bellek kullanımı
  `maxRows × maxColumns × maxUnits` ile sınırlıdır.
- ZIP önizlemesi üyeleri iç adaptörlere devreder ve birim türünü `arsiv_uyesi` yapar.

## Profil ve sözlük

`OperatorProfile`, sütun takma adlarını, tarih/saat/süre biçimlerini, kod sözlüğünü ve
altbilgi kalıplarını taşır. Profil yoksa adaptörler sütun eşlemesi yapamaz. Sözlükte
bulunmayan tür veya yön değeri tahmin edilmez; `unknown` ve uyarı üretilir.

```ts
import type { OperatorProfile } from "@tabulith/parser-core";

declare const verifiedProfile: OperatorProfile;
const profile = verifiedProfile;
```

Yayımlanan SDK iki operatör profili içerir: `@tabulith/profile-turkcell-tr` 1.2.0 (tam
doğrulandı) ve `@tabulith/profile-vodafone-tr` 1.1.1 (tam doğrulandı).

```ts
import { turkcellTrPdfProfile, turkcellTrPdfVerification } from "@tabulith/profile-turkcell-tr";
import { vodafoneTrXlsxProfile, vodafoneTrXlsxVerification } from "@tabulith/profile-vodafone-tr";

// Doğrulama düzeyi makine tarafından okunabilir.
console.log(turkcellTrPdfVerification.level); // "full"
console.log(turkcellTrPdfVerification.provisional); // []
console.log(vodafoneTrXlsxVerification.level); // "full"
console.log(vodafoneTrXlsxVerification.provisional); // ["reportedCountLabel"]

// Profilin doğrulanmış girdi biçimleri.
console.log(vodafoneTrXlsxProfile.testedFormats); // ["xlsx"]
```

`testedFormats` alanı, profilin hangi girdi biçimlerinde gerçekten test edildiğini bildirir.
Tüketici uygulamalar seçili profilin dosya biçimini destekleyip desteklemediğini bu alanla
denetlemeli ve desteklenmeyen biçimde profili sessizce uygulamamalıdır.

Her iki profil de tam doğrulanmıştır: sütun başlıkları, TİP kod sözlüğü ve süre biçimi
belgeyle eşleşir. Yön yalnız TİP kodu açıklamasında geçiyorsa atanır; belirsiz yönler
`bilinmiyor` kalır ve kayıt `inceleme` durumuna ayrılır. Vodafone profilinde saat dilimi
belgede yoktur; `timezoneSource: "user"` kullanıcı teyidini bildirir ve kayıtlar engelleyici
olmayan `TIMEZONE_USER_CONFIRMED` bilgi kodunu taşır. Profil varsayımı (`timezoneSource:
"profile"`) ise `TIMEZONE_ASSUMED` üretir ve kaydı `inceleme` durumuna alır.

`OperatorProfile.reportedCountLabel` alanı, kaynakta bildirilen kayıt sayısının etiketini
taşır. Adaptör bu satırı okuduğunda `reported-count` olayı üretilir, satır veri sayılmaz ve
manifest `sayim_mutabakati` değeri `eslesti`/`farkli` olarak hesaplanır.

Başka bir operatör veya genel profil yayımlanmıyor. Tüketici kendi doğrulanmış
`OperatorProfile` nesnesini `createRun({ profile })` çağrısına verebilir. Profil yoksa
adaptörler `COLUMN_MAPPING_MISSING` hatası üretir; sahte başarı üretilmez.

`@tabulith/test-profile` yalnız testlerde kullanılan **private** bir fixture’dır; ürün
profili değildir ve yayımlanmaz.

## Dışa aktarma

```ts
import { toJsonl } from "@tabulith/export-jsonl";
import { toCsv } from "@tabulith/export-csv";

const records = collectedRecords.map(toExportRecord);
const jsonl = toJsonl(records);
const csv = toCsv(records, { includeBom: true });

const maskedJsonl = toJsonl(records, { maskParties: true, includeRawData: false });
const maskedCsv = toCsv(records, { maskParties: true, includeRawData: false });
```

JSONL ve CSV alan adları Türkçe ASCII `snake_case` biçimindedir. CSV'de formül
enjeksiyonuna yol açabilecek hücreler korunur; JSONL ham değerleri değiştirmez.

Maskeleme seçenekleri:

| Seçenek           | Varsayılan | Etki                                                            |
| ----------------- | ---------- | --------------------------------------------------------------- |
| `maskParties`     | `false`    | Taraf ham ve E.164 alanlarını `***` ile değiştirir              |
| `includeRawData`  | koşullu    | `false` ise `ham_veri` alanı çıktıya yazılmaz                   |
| `maskedFieldFlag` | `false`    | `numara_maskelendi` ve `ham_veri_dahil_edildi` alanlarını yazar |

`includeRawData` verilmezse `maskParties` açıkken `false`, aksi halde `true` kabul edilir.
Böylece `maskParties: true` tek başına ham satırdaki telefon numaralarını da çıkarır. Ham
veriyi açıkça isteyen kullanıcı `includeRawData: true` vermelidir. `maskParties: true` veya
`includeRawData: false` kullanıldığında durum alanı otomatik olarak çıktıya eklenir;
`maskedFieldFlag: true` bu alanları maskeleme olmasa da yazar.
Veri miktarı alanları (`veri_miktari.ham`, `veri_miktari.bayt`, `veri_miktari.birim`,
`veri_miktari.okunamadi`) CSV sütunlarında ve JSONL kayıtlarında Türkçe adlarla yer alır.

## Doğrulama

```ts
import { assertValidRun, validateRun } from "@tabulith/validation";

assertValidRun(records, manifest);
const report = validateRun(records, manifest);
if (!report.ok) console.error(report.issues);
```

`validateRun`, kayıt şemasını, manifesti, kaynak satırı muhasebesini ve özet-kayıt
eşitliğini denetler.

## ZIP ve şifreli dosyalar

`createZipAdapter({ innerAdapters })` ile arşiv üyelerine özel adaptör listesi verilebilir.
Parola yalnız `createRun({ password })` ile işlem anında geçirilir. Parola loglanmaz,
manifeste ve çıktıya yazılmaz.

`@tabulith/adapter-xlsx`, OLE/CFB kapsayıcısındaki şifreli OOXML dosyalarını bellek içinde
çözer. Agile (AES-CBC + SHA ailesi) ve Standard (AES-128 + SHA-1) kombinasyonları test
edilmiştir. CryptoAPI/RC4 ve BIFF `FILEPASS` şifrelemesi desteklenmez. Eksik parola
`PASSWORD_REQUIRED`, yanlış parola `WRONG_PASSWORD`, desteklenmeyen algoritma
`ENCRYPTION_UNSUPPORTED` üretir.

```ts
const run = await parser.createRun({
  input: bytesInputSource("sifreli.xlsx", bytes),
  profile: telecomTrProfile,
  password: kullaniciParolasi,
});
```

## PDF OCR

OCR son çaredir. `adapter-pdf`, yalnız metin katmanı yetersiz sayfalarda OCR kullanır.
Tarayıcıda `adapter-ocr` motoru Tesseract.js worker'ı ve aynı-origin WASM/dil dosyalarıyla
çalışır.

```ts
import { createTesseractOcrEngine } from "@tabulith/adapter-ocr";
import { createPdfAdapter } from "@tabulith/adapter-pdf";

const engine = createTesseractOcrEngine({
  languages: ["tur", "eng"],
  workerPath: "/ocr/worker.min.js",
  corePath: "/ocr/core/tesseract-core-lstm.wasm.js",
  langPath: "/ocr/lang",
  gzip: false,
});

const pdf = createPdfAdapter({
  ocr: {
    engine,
    languages: ["tur", "eng"],
    minTextCharacters: 20,
    lowConfidenceThreshold: 60,
    renderScale: 2,
  },
});
```

OCR ile üretilen kayıtların `kalite.durum` değeri her zaman `inceleme` olur. Sayfa
güveni eşiğin altındaysa `OCR_LOW_CONFIDENCE`, kayıt incelemeye ayrıldıysa
`OCR_RECORD_REVIEW` uyarısı eklenir. Manifest `calisma_ortami` alanı OCR motoru, sürümü ve
dilleri taşır; `kaynak_birimleri[].ocr_kullanildi` ilgili sayfayı işaretler.

### OCR varlık manifesti

Aynı origin'de yayımlanan `ocr/manifest.json` her varlık için `id`, `kind`, `language`,
`url`, `sha256`, `bytes`, `license` ve `source` alanlarını taşır. `url` yalnız göreli ve
aynı origin altındaki bir yol olabilir; mutlak, şema içeren veya `..` içeren URL'ler
reddedilir. Uygulamalar varlıkları indirdikten sonra boyut ve SHA-256 doğrulaması
yapmalıdır:

```ts
import { fetchVerifiedOcrAsset, parseOcrAssetManifest } from "@tabulith/adapter-ocr";

const manifest = parseOcrAssetManifest(await (await fetch("/ocr/manifest.json")).json());
for (const asset of manifest.assets) {
  const bytes = await fetchVerifiedOcrAsset(asset);
  // Aynı-origin Cache Storage'a yazın; Tesseract aynı URL'den okuyacaktır.
}
```

Dil paketleri ana uygulama kabuğuna precache edilmez; kullanıcı ilk OCR kullanımında
boyutu ve dili görür. Türkçe `tur`, gerekirse `eng` paketi indirilir. Model dosyası,
telefon numarası veya OCR metni hiçbir uzak servise gönderilmez.

Lisanslar: Tesseract.js ve tesseract.js-core Apache-2.0; dil verisi tessdata projesinden
Apache-2.0 koşullarıyla gelir. Her varlığın lisansı ve kaynağı manifestte ayrıca belirtilir.

## Sürümleme

- Paket sürümleri SemVer 2.0.0 izler.
- Şema sürümü (`sema_surumu`), manifest sürümü, parser sürümü ve uygulama sürümü ayrıdır.
- Yayımlanmış sürümün içeriği değiştirilmez; düzeltme yeni sürümle yapılır.
- npm yayını OIDC Trusted Publishing ve provenance ile yapılır.

## Dosya güvenliği yardımcıları

`@tabulith/parser-core` aşağıdaki yardımcıları dışa aktarır:

- `isOoxmlZipContainer(bytes)`: ZIP merkezi dizinindeki girdi adlarına göre OOXML çalışma
  kitabı tanılaması yapar; üye içeriğinde metin aramaz.
- `inspectFileName(fileName)`: kontrol karakteri, yol ayırıcı ve aşırı uzunluk sinyali
  üretir.
- `sanitizeDownloadBaseName(fileName)`: yalnız indirme dosyası adı için güvenli taban ad
  üretir; manifestteki ham dosya adını değiştirmez.
- `mimeMatchesFormat(mimeType, format)`: MIME ipucunu algılanan biçimle karşılaştırır.

## Güvenlik

- Ham değerler normalize değerlerle ezilmez.
- Eksik veya belirsiz veri tahmin edilmez.
- Kaynak satırı sessizce atlanmaz; muhasebe manifestte görünür.
- Dosyalar, parolalar, kayıtlar ve OCR görüntüleri varsayılan olarak cihazda kalır.
