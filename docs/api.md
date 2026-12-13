# SDK API Referansı

Tabulith SDK'sı, ayrıştırma çekirdeğini React, DOM ve PWA kabuğundan bağımsız paketler
olarak sunar. Paketler yalnız npm üzerinden kurulabilir; tarayıcıya özgü dosya seçimi ve
worker kodu uygulama katmanında kalır.

## Paketler

| Paket                          | Görev                                                             |
| ------------------------------ | ----------------------------------------------------------------- |
| `@tabulith/record-schema`      | İç kayıt modeli, Türkçe dışa aktarma modeli, katalog ve doğrulama |
| `@tabulith/parser-core`        | Adaptör kaydı, olay akışı, iptal, limitler, muhasebe ve manifest  |
| `@tabulith/adapter-csv`        | CSV kodlama, ayırıcı ve mantıksal satır ayrıştırma                |
| `@tabulith/adapter-xlsx`       | XLSX ve XLS (BIFF8) salt okunur çalışma sayfası erişimi           |
| `@tabulith/adapter-pdf`        | PDF.js metin katmanı, koordinat, satır grubu ve OCR yedeği        |
| `@tabulith/adapter-ocr`        | Tesseract.js motoru, dil paketi manifesti ve SHA-256 doğrulaması  |
| `@tabulith/adapter-zip`        | Güvenli ZIP açma, kota, ZipCrypto/AES ve üye adaptör devri        |
| `@tabulith/profile-telecom-tr` | Türk telekom genel profili ve sürümlü kod sözlüğü                 |
| `@tabulith/validation`         | Kayıt, manifest, sayım ve muhasebe doğrulaması                    |
| `@tabulith/export-jsonl`       | Türkçe alan adlarıyla UTF-8 JSONL                                 |
| `@tabulith/export-csv`         | Türkçe sütun başlıklarıyla güvenli CSV                            |
| `@tabulith/worker-protocol`    | UI ↔ Web Worker mesaj sözleşmesi                                  |

## Kurulum

```bash
pnpm add @tabulith/record-schema @tabulith/parser-core @tabulith/adapter-csv \
  @tabulith/profile-telecom-tr @tabulith/export-jsonl @tabulith/validation
```

Çalışan bir örnek `examples/sdk-kullanim/index.mjs` altındadır. Örnek, yayımlanmış paket
sürümleriyle ayrı bir projede çalıştırılmayı doğrular.

## Ayrıştırma

```ts
import { bytesInputSource, createParser } from "@tabulith/parser-core";
import { csvAdapter } from "@tabulith/adapter-csv";
import { telecomTrProfile } from "@tabulith/profile-telecom-tr";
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

## Profil ve sözlük

`OperatorProfile`, sütun takma adlarını, tarih/saat/süre biçimlerini, kod sözlüğünü ve
altbilgi kalıplarını taşır. Profil yoksa adaptörler sütun eşlemesi yapamaz. Sözlükte
bulunmayan tür veya yön değeri tahmin edilmez; `unknown` ve uyarı üretilir.

```ts
import { telecomTrProfiles, findTelecomTrProfile } from "@tabulith/profile-telecom-tr";

const profile = findTelecomTrProfile("vodafone-tr");
const all = telecomTrProfiles;
```

`telecomTrProfiles` genel profili ve dört sentetik operatör profilini birlikte verir.
`findTelecomTrProfile` bilinmeyen kimlik için `null` döndürür; uygulama katmanı bu durumu
`PROFILE_UNKNOWN` hatasına dönüştürür.

## Dışa aktarma

```ts
import { toJsonl } from "@tabulith/export-jsonl";
import { toCsv } from "@tabulith/export-csv";

const records = collectedRecords.map(toExportRecord);
const jsonl = toJsonl(records);
const csv = toCsv(records, { includeBom: true });
```

JSONL ve CSV alan adları Türkçe ASCII `snake_case` biçimindedir. CSV'de formül
enjeksiyonuna yol açabilecek hücreler korunur; JSONL ham değerleri değiştirmez.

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
