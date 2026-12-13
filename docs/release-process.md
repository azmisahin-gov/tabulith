# Sürüm Süreci

## Sürümleme

SemVer 2.0.0:

- `MAJOR`: geriye uyumsuz API veya kayıt şeması değişikliği.
- `MINOR`: geriye uyumlu yeni özellik.
- `PATCH`: geriye uyumlu düzeltme.
- Ön sürümler: `alpha`, `beta`, `rc`.

`schemaVersion`, manifest sürümü, paket sürümü ve uygulama sürümü ayrı kavramlardır.

## Değişiklik kaydı

Her paket değişikliği `.changeset` kaydı gerektirir. Yayımlanmış sürümün içeriği sonradan
değiştirilmez; düzeltme yeni sürümle yapılır.

## Yayın kapısı

1. `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` başarılı.
2. `pnpm build` başarılı.
3. Paket sınırı, fixture ve `npm pack` içerik kontrolleri başarılı.
4. Güvenlik taramasında çözülmemiş kritik/yüksek bulgu yok.
5. Destek matrisi, README, gizlilik ve changelog güncel.
6. `exports`, `files`, `license` ve `repository` alanları geçerli.
7. Chromium uçtan uca testi CSV/XLSX/XLS/PDF/ZIP ve şifreli ZIP için başarılı.
8. Service worker precache listesi PDF worker'ı ve standart yazı tiplerini içeriyor.
9. Geri alma yöntemi doğrulanmış.

## GitHub Pages

`main` üzerine birleşen ve CI kontrollerini geçen commit, Actions üzerinden Pages'e
dağıtılır. `VITE_BASE=/<repo>/` kullanılır. Kaynak klasör doğrudan kopyalanmaz; build
artifact yayımlanır.

## npm

- Tercih edilen yöntem npm Trusted Publishing (OIDC).
- `id-token: write` yalnız yayın işine verilir.
- Uzun ömürlü npm write token saklanmaz.
- `publishConfig.access` public, `provenance` etkin olur.
- npm Trusted Publisher ayarı depo sahibi tarafından bir kez yapılır.

> Not: Bu depodaki yayın iş akışı iskeleti bu ortamda çalıştırılmamıştır. İlk yayından önce
> workflow adı, environment adı ve depo eşleşmesi npm tarafında doğrulanmalıdır.
