# Tabulith 3.0.0 — Yayımlanan SDK’da profil yok

**Sürüm:** 3.0.0
**Tarih:** 15 Aralık 2026

## Özet

Doğrulanmamış hiçbir operatör veya genel profil yayımlanmıyor. `telecom-tr-genel` dâhil tüm
profiller yayımlanan SDK’dan kaldırıldı. Yalnız testlerde kullanılan private
`@tabulith/test-profile` fixture’ı kaldı; bu paket SDK sürüm tarball’larına dâhil edilmez.

## Kırıcı değişiklik

- `@tabulith/profile-telecom-tr` yayımlanmıyor.
- `telecom-tr-genel`, `testProfile` benzeri yerleşik profil kayıt defteri yok.
- SDK tüketicisi gerçek kaynak dokümanla doğrulanmış `OperatorProfile` nesnesini kendisi
  sağlamalıdır.
- Profil yoksa adaptörler `COLUMN_MAPPING_MISSING` hatası üretir; sahte başarı üretilmez.

## Test fixture’ı

- `@tabulith/test-profile` **private** bir pakettir.
- Yalnız CSV, XLSX, XLS ve PDF adaptör testlerinde ve geliştirici demosunda kullanılır.
- Ürün veya operatör profili değildir; gerçek döküm için kullanılmamalıdır.

## Geliştirici demosu

`apps/web` yalnız private test profilini kullanır ve arayüzde bunu açıkça belirtir. Ürün
uygulamaları gerçek dosya işleme için doğrulanmış profil sağlamalıdır.

## Neler değişti?

- Profil paketi `packages/test-profile` altında private test fixture’ına dönüştürüldü.
- Adaptör testleri ve altın testler `testProfile` kullanacak şekilde güncellendi.
- SDK tüketici ve pilot doğrulamaları test profiliyle çalışır.
- README, API, geliştirme, profil ve fixture belgeleri güncellendi.
- Sürüm 3.0.0.

## Doğrulama

- Biçim, lint, typecheck, birim/altın testleri ve kapsam eşiği.
- Üretim derlemesi.
- Chromium uçtan uca duman testi.
- Paket sınırı, fixture gizlilik ve paket içerik kontrolleri.
- Harici SDK tüketici testi ve SDK pilotu.
