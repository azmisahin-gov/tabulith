# @tabulith/adapter-ocr

Yerel Tesseract.js OCR motoru, aynı-origin WASM/worker yolu ve SHA-256 doğrulamalı dil
paketi yardımcıları.

- OCR yalnız metin katmanı yetersiz PDF sayfalarında yedek olarak kullanılmalıdır.
- `createTesseractOcrEngine()` motoru; `workerPath`, `corePath` ve `langPath` aynı origin'e
  verilmelidir.
- `parseOcrAssetManifest()` ve `fetchVerifiedOcrAsset()` dil paketlerini boyut ve SHA-256
  ile doğrular.
- OCR kayıtlarının varsayılan kalite durumu `inceleme` olmalıdır; `OCR_LOW_CONFIDENCE` ve
  `OCR_RECORD_REVIEW` uyarıları kullanılır.
- OCR görüntüsü, metni veya dil paketi hiçbir bulut servisine gönderilmez.

Dil paketleri `tur` (temel) ve `eng` olarak sunulur. Paketler ana uygulama kabuğuna
precache edilmez; kullanıcı onayıyla indirilir.
