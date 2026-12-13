# Mimari

## Katmanlar

```mermaid
flowchart TB
  UI[apps/web<br/>React + Vite PWA] --> Worker[Web Worker]
  Worker --> Core[parser-core]
  Core --> Schema[record-schema]
  Core --> CSV[adapter-csv]
  Core --> XLSX[adapter-xlsx]
  Core --> PDF[adapter-pdf]
  PDF --> OCR[adapter-ocr]
  Core --> ZIP[adapter-zip]
  ZIP --> CSV
  ZIP --> XLSX
  ZIP --> PDF
  Core --> Profile[profile-telecom-tr]
  Core --> Validation[validation]
  UI --> ExportJSONL[export-jsonl]
  UI --> ExportCSV[export-csv]
  UI --> Protocol[worker-protocol]
```

Bağımlılık yönü yalnızca **UI → SDK** olur. `parser-core`, `record-schema`, doğrulama ve
dışa aktarma paketleri React, DOM, `window`, `document`, Service Worker veya UI
kütüphanesine bağımlı olamaz.

## Sorumluluklar

- **`apps/web`**: dosya seçimi, profil seçimi, iş durumu, indirme ve PWA kaydı.
- **`packages/parser-core`**: adaptör seçimi, olay akışı, iptal, limitler, satır muhasebesi,
  manifest ve kararlı kayıt kimliği.
- **`packages/record-schema`**: iç model, Türkçe dışa aktarma modeli, uyarı kataloğu,
  doğrulama ve tek dönüşüm noktası.
- **`packages/adapters/*`**: yalnız kendi girdi biçimini okur. CSV, XLSX/XLS ve PDF
  adaptörleri ortak `buildTableRecordDraft()` dönüşümünü kullanır. PDF adaptörü metin
  katmanı yetersiz sayfalarda `adapter-ocr` motorunu yedek olarak çağırır. ZIP adaptörü
  üyeleri ilgili adaptöre devreder ve kaynak konumuna arşiv bilgisini ekler.
- **`packages/profiles/*`**: sütun eşlemeleri, sözlükler ve profil sürümü.
- **`packages/export-*`**: kayıtları JSONL/CSV çıktısına dönüştürür; kaynağı değiştirmez.

## Dış kütüphaneler

- `@e965/xlsx`: XLSX/XLS (BIFF) salt okunur hücre erişimi ve CFB/OLE kapsayıcı okuma. Formül çalıştırılmaz.
- `@noble/ciphers` / `@noble/hashes`: şifreli OOXML (Agile ve Standard) için AES-CBC/ECB ve SHA ailesi. MIT lisanslı, denetlenmiş, yalnız yerel çalışır; parola veya düz kopya dışarı gönderilmez.
- `pdfjs-dist`: PDF metin katmanı, kelime koordinatları ve parola doğrulaması. Worker ve
  standart yazı tipleri aynı origin'den sunulur.
- `@zip.js/zip.js`: ZIP okuma, ZipCrypto/AES parola doğrulaması ve akış. Web worker'lar
  kapatılır; açma işi parser worker'ı içinde yürür.
- `tesseract.js` / `tesseract.js-core`: yerel OCR motoru, LSTM WASM çekirdeği ve aynı-origin
  worker. Dil verisi `tur`/`eng` olarak ayrı indirilir ve SHA-256 ile doğrulanır.
- OCR varlıkları `apps/web/public/ocr/manifest.json` içindeki boyut ve SHA-256 değerleriyle
  denetlenir; dil dosyaları ana uygulama precache listesine alınmaz.

## Olay akışı

```ts
const run = await parser.createRun({ input, profile, limits, signal });
for await (const event of run.events()) {
  // record | progress | warning | error | complete
}
```

- `record`: SDK iç modelinde tek kayıt.
- `environment`: OCR motoru/sürümü ve dil listesi gibi manifest ortam bilgisi.
- `progress`: aşama ve işlenen kaynak satırı.
- `warning`: kaynak birimine veya kayda bağlı Türkçe açıklamalı uyarı.
- `error`: açık hata; `fatal` ise iş tamamlanmış sayılmaz.
- `complete`: Türkçe manifest ve özet.

## Kaynak satırı muhasebesi

Her kaynak birimi için:

```text
ham_satir_sayisi = aday_satir_sayisi + baslik + altbilgi + bos + atlanan
aday_satir_sayisi = kabul + inceleme + reddedilen_aday
```

Eşitlik tutmazsa `ACCOUNTING_MISMATCH` üretilir ve iş sessizce başarılı sayılmaz.

## Ortamdan bağımsızlık

Girdi `InputSource` soyutlamasıyla verilir. Tarayıcı `File` nesnesi UI katmanında kalır.
Çekirdek SHA-256 için `globalThis.crypto.subtle`, saat dilimi için `Intl` kullanır.

## Arşiv kaynağı

ZIP üyeleri için kayıt `kaynak` alanı şu ek bilgileri taşır:

- `kapsayici_bicim: "zip"`
- `arsiv_uyesi_adi`: üye yolu; iç içe arşivde `dış.zip!/iç.zip!/dosya.csv`
- `arsiv_uyesi_bicimi`: üyenin gerçek biçimi
- `arsiv_uyesi_sha256`: açılmış üye baytlarının özeti

Her üye ayrı `arsiv_uyesi` kaynak birimi olarak muhasebeleştirilir. Desteklenmeyen,
güvenli olmayan veya kota aşan üye sessizce atlanmaz; uyarı ve sıfır satırlı birim üretilir.
Üye türü ZIP merkezi dizinindeki girdi adları ve adaptör imzalarıyla belirlenir; üye
içeriğinde geçen metinler tek başına tür kanıtı sayılmaz.
