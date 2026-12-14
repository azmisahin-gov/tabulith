# @tabulith/parser-core

Adaptör kaydı, dosya biçimi seçimi, olay akışı, iptal, kaynak satırı muhasebesi ve manifest üretiminden sorumludur.

React, DOM, `window`, `document` veya Service Worker API'lerine bağımlı değildir. Girdi, `InputSource` soyutlamasıyla verilir.

```ts
import { createParser, bytesInputSource } from "@tabulith/parser-core";

const parser = createParser({ adapters: [csvAdapter] });
const run = await parser.createRun({
  input: bytesInputSource("ornek.csv", bytes),
  profile,
});
for await (const event of run.events()) {
  // record / progress / warning / error / complete
}

const preview = await parser.preview({
  input: bytesInputSource("ornek.xlsx", bytes),
  profile,
  maxUnits: 5,
  maxRows: 20,
  maxColumns: 50,
});
// preview.units[].headers / matchedFields / unmatchedColumns / ambiguousFields
```

`preview()` tam kayıt üretmeden CSV, XLSX/XLS, PDF ve ZIP başlıklarını okur. Önizleme
`maxUnits`, `maxRows` ve `maxColumns` ile sınırlanır; kayıt muhasebesi veya manifest
üretmez.
