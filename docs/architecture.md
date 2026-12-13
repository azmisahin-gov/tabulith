# Mimari

## Katmanlar

```mermaid
flowchart TB
  UI[apps/web<br/>React + Vite PWA] --> Worker[Web Worker]
  Worker --> Core[parser-core]
  Core --> Schema[record-schema]
  Core --> AdapterCSV[adapter-csv]
  Core --> AdapterZIP[adapter-zip]
  AdapterZIP --> AdapterCSV
  AdapterCSV --> Core
  AdapterZIP --> Core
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
- **`packages/adapters/*`**: yalnız kendi girdi biçimini okur. `adapter-zip` kapsayıcıyı
  güvenli biçimde açar ve desteklenen CSV üyelerini `adapter-csv`'ye devreder.
- **`packages/profiles/*`**: sütun eşlemeleri, sözlükler ve profil sürümü.
- **`packages/export-*`**: kayıtları JSONL/CSV çıktısına dönüştürür; kaynağı değiştirmez.

## Olay akışı

```ts
const run = await parser.createRun({ input, profile, limits, signal });
for await (const event of run.events()) {
  // record | progress | warning | error | complete
}
```

- `record`: SDK iç modelinde tek kayıt.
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
