# Tabulith 1.1.4 sürüm notları

## Eklendi

- `@tabulith/profile-telecom-tr`: `telecomTrProfiles` dizisi ve `findTelecomTrProfile()`
  kimlik çözümleyicisi.
- Web uygulamasında genel profil ile birlikte `vodafone-tr`, `turkcell-tr` ve
  `turk-telekom-tr` sentetik operatör profilleri de seçilebiliyor.
- Worker, seçilen profil kimliğini kayıt defterinden çözüyor; bilinmeyen kimlik
  `PROFILE_UNKNOWN` hatası üretiyor.
- Chromium uçtan uca testine Vodafone profiliyle CSV ayrıştırma senaryosu eklendi.

## Değişti

- Arayüzde operatör bazlı profillerin sentetik olduğu ve resmî şartname sayılmadığı
  açıkça belirtiliyor.
- `@tabulith/profile-telecom-tr` 1.2.0 sürümüne yükseltildi.
- Uygulama sürümü 1.1.4.

## Paket sürümleri

- `@tabulith/profile-telecom-tr` 1.2.0
- Diğer SDK paketleri 1.1.3 sürümündeki sürümlerini korur.
- Uygulama sürümü 1.1.4.

## Doğrulama

Yerel doğrulama hattı geçti: biçim, lint, tip denetimi, birim/altın testleri, kapsam
eşikleri, üretim derlemesi, paket sınırı, fixture gizliliği, paket içeriği, harici SDK
tüketicisi, SDK pilotu, yayın hazırlığı ve Chromium uçtan uca testi (operatör profili ve
başarısız iş manifesti dahil).

## Not

Operatör bazlı profiller sentetiktir; gerçek operatör dökümü için kaynak dokümanıyla
doğrulama gerekir. Şifreli XLS (BIFF `FILEPASS`) desteği bu sürümde de yoktur.
