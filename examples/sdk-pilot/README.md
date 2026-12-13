# SDK iç entegrasyon pilotu

Bu örnek, Tabulith SDK paketlerinin yerel tarball sürümünü ayrı bir Node.js
projesine kurup uçtan uca kullanır. Amaç, npm yayını yapılmadan önce paket
sınırlarının, dışa açık API'lerin ve yeni özelliklerin tüketici tarafında
çalıştığını doğrulamaktır.

## Kapsam

- `@tabulith/adapter-csv` ve `vodafone-tr` profiliyle sentetik CSV ayrıştırma.
- `@tabulith/adapter-xlsx` ile parola korumalı Agile OOXML/XLSX çözme.
- `@tabulith/validation` ile kayıt ve manifest doğrulama.
- `@tabulith/export-jsonl` ile Türkçe alan adlarıyla JSONL üretimi.

Parola yalnız çalışma anında `createRun({ password })` seçeneğiyle verilir;
örnekte sabit bir sentetik test parolası kullanılır. Parola manifeste, JSONL
çıktısına veya günlüklere yazılmaz.

## Çalıştırma

Depo kökünde:

```bash
pnpm build
pnpm verify:sdk-pilot
```

`verify:sdk-pilot`, paketleri geçici bir dizine `pnpm pack` ile paketler,
bağımlılıkları tarball dosyalarına çevirir, `npm install` çalıştırır ve bu
örneği ayrı bir tüketici projesinde yürütür. Geçici dizin iş sonunda silinir.

Yerel tarball artefaktlarını kalıcı olarak üretmek için:

```bash
pnpm release:sdk
```

Bu komut `artifacts/sdk-tarballs/` altında paketleri, `sdk-release.json`
özetini ve `SHA256SUMS` dosyasını oluşturur. `artifacts/` dizini sürüm
kontrolüne eklenmez.
