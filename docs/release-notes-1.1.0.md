# Tabulith 1.1.0 sürüm notları

## Öne çıkanlar

- Şifreli OOXML/XLSX desteği: Agile (AES-CBC + SHA ailesi) ve Standard (AES-128 + SHA-1)
  dosyalar parola ile bellek içinde çözülür.
- Vodafone, Turkcell ve Türk Telekom için sentetik operatör profilleri ve sürümlü kod
  sözlükleri eklendi.
- Her operatör profili için CSV altın fixture ve `.expected.json` seti eklendi.
- SDK paketleri için tarball artefakt üretimi ve iç entegrasyon pilotu eklendi.

## Paketler

- `@tabulith/adapter-xlsx` 1.1.0
  - `capabilities.password` etkinleştirildi.
  - OLE/CFB içindeki `EncryptionInfo` ve `EncryptedPackage` akışları okunur.
  - Eksik parola `PASSWORD_REQUIRED`, yanlış parola `WRONG_PASSWORD`, desteklenmeyen
    algoritma `ENCRYPTION_UNSUPPORTED` üretir.
  - `@noble/ciphers` ve `@noble/hashes` bağımlılıkları eklendi (MIT).
- `@tabulith/profile-telecom-tr` 1.1.0
  - `vodafone-tr`, `turkcell-tr` ve `turk-telekom-tr` profilleri eklendi.
  - Profiller sentetiktir; resmî operatör şartnamesi değildir.
- `@tabulith/adapter-zip` 1.0.1
  - `@tabulith/adapter-xlsx` bağımlılık sürümü güncellendi.

## Testler

- Şifreli Agile ve Standard XLSX fixture'ları doğru parola, yanlış parola ve eksik parola
  senaryolarıyla test edildi.
- Üç operatör profili için altın testler kayıt, kaynak konumu, uyarı ve manifest
  eşitliğini doğrular.
- `pnpm verify:sdk-pilot`, tarball paketlerini ayrı bir projede kurup CSV ve şifreli XLSX
  akışını uçtan uca çalıştırır.

## Bilinen sınırlar

- CryptoAPI/RC4 ve BIFF `FILEPASS` şifrelemesi desteklenmez.
- Operatör profilleri yalnız sentetik fixture ile doğrulanmıştır; gerçek döküm için kaynak
  dokümanı ve yetkili örnek gerekir.
- Bu sürümde npm registry'ye gerçek yayın yapılmamıştır. Tarball artefaktları yerel ve
  GitHub Release artefaktı olarak üretilir.
