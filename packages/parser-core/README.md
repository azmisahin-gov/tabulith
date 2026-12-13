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
```
