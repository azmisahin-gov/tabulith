# Tabulith SDK Kullanım Örneği

Bu örnek, Tabulith paketlerini başka bir Node.js projesinden yalnız npm bağımlılıklarıyla
kullanmayı gösterir. Dosya yüklemez, ağa bağlanmaz ve örnek CSV içeriği sentetiktir.

## Kurulum

```bash
pnpm add @tabulith/parser-core @tabulith/adapter-csv @tabulith/profile-telecom-tr \
  @tabulith/record-schema @tabulith/export-jsonl @tabulith/validation
node index.mjs
```

Beklenen çıktı:

```text
SDK örneği geçti: 2 kayıt, 2 uyarı, şema 1.1.0.
```

`index.mjs` akışı:

1. CSV baytlarını `bytesInputSource` ile sarar.
2. `createParser` ve `csvAdapter` ile olay akışını başlatır.
3. Her `record` olayını `toExportRecord` ile Türkçe dışa aktarma modeline çevirir.
4. `manifest` olayını ve kaynak satırı muhasebesini `assertValidRun` ile doğrular.
5. `toJsonl` ile Türkçe alan adlarıyla JSONL üretir.

## Notlar

- Tarayıcıya özgü dosya seçimi, worker ve PWA kodu SDK paketlerinden ayrıdır.
- PDF OCR kullanmak için `@tabulith/adapter-pdf` ve `@tabulith/adapter-ocr` paketlerini
  ekleyin; OCR dil paketlerini aynı origin'den indirip SHA-256 ile doğrulayın.
- Paketler `workspace:*` yerine yayımlanmış SemVer sürümleriyle kurulmalıdır.
