# Geliştirme

## Kurulum

```bash
corepack enable
pnpm install
```

## Komutlar

| Komut                    | Açıklama                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `pnpm dev`               | Vite geliştirme sunucusu                                                               |
| `pnpm build`             | Bütün paketler ve PWA üretim derlemesi                                                 |
| `pnpm typecheck`         | TypeScript strict denetimi                                                             |
| `pnpm test`              | Vitest birim ve altın testler                                                          |
| `pnpm coverage`          | Kapsam raporu ve zorunlu kapsam eşiği kontrolü                                         |
| `pnpm lint`              | ESLint                                                                                 |
| `pnpm format:check`      | Prettier denetimi                                                                      |
| `pnpm verify:boundaries` | Paket sınırı ve yasak import kontrolü                                                  |
| `pnpm verify:fixtures`   | Fixture hassas veri kontrolü                                                           |
| `pnpm verify:sdk`        | Harici SDK tüketici testi (tarball + npm kurulumu)                                     |
| `pnpm verify:sdk-pilot`  | SDK tarball iç entegrasyon pilotu                                                      |
| `pnpm release:sdk`       | SDK tarball artefaktlarını ve SHA-256 özetini üret                                     |
| `pnpm sbom`              | CycloneDX SBOM üretimi                                                                 |
| `pnpm e2e:smoke`         | Chromium ile CSV/XLSX/şifreli XLSX/XLS/PDF/şifreli PDF/ZIP/karışık ZIP/OCR duman testi |
| `pnpm verify`            | Biçim, lint, tip, kapsam, test, derleme ve yayın kontrolleri                           |

`pnpm dev` ve `pnpm build` sırasında PDF.js ve OCR varlıkları `apps/web/public/` altına
kopyalanır. OCR dil paketleri depoda tutulmaz; `@tesseract.js-data` paketlerinden build
sırasında hazırlanır ve SHA-256 manifesti üretilir.

Uçtan uca test için önce üretim derlemesini önizleyin:

```bash
pnpm build
pnpm --filter @tabulith/web preview --port 12000 --host 0.0.0.0
E2E_BASE_URL=http://localhost:12000/ pnpm e2e:smoke
```

## Paket geliştirme

- Yeni paket `packages/<ad>/` altında açılır ve `@tabulith/<ad>` adını kullanır.
- `exports`, `files`, `sideEffects`, `license` ve `repository` alanları zorunludur.
- Çekirdek paketlere React veya DOM bağımlılığı eklenmez.
- Testler `src/**/*.test.ts` altında tutulur.
- Yeni dışa açık API testsiz eklenmez.
- Tarayıcıya özgü adaptörler `capabilities` alanında `worker`, `password` ve `ocr`
  yeteneklerini açıkça bildirir.

## Fixture kuralları

- Bütün test dosyaları sentetiktir.
- Gerçek operatör dökümü, gerçek telefon numarası, e-posta veya özel anahtar konmaz.
- Sentetik numaralar `0555` veya `+90555` aralığını kullanır.
- Altın test beklenen kayıt, uyarı, kaynak konumu ve sayım bilgilerini içerir.
- Yayımlanan SDK’da operatör veya genel profil yoktur; 3.0.0 sürümünde tümü kaldırıldı.
  Adaptör testleri `@tabulith/test-profile` private fixture’ını kullanır.
- Şifreli XLSX fixture'ları sentetik parolayla üretilir; parola test kodunda açıkça
  tanımlanır ve dosya içine, manifeste veya günlüklere yazılmaz.

## Yeni adaptör ekleme

1. `ParserAdapter` sözleşmesini uygulayın (`probe`, `parse`, `capabilities`).
2. `unit-start`, `record`, `skip`, `warning`, `progress` olaylarını üretin.
3. Her kaynak satırını bir kategoriye atayın.
4. Altın test ve destek matrisi satırı ekleyin.
5. Test edilmeyen biçimi “destekleniyor” olarak işaretlemeyin.
