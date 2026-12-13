# Tabulith 1.1.6 sürüm notları

## Eklendi

- `@tabulith/profile-telecom-tr`: bilirkişi tarafından verilen operatör `Tip` kodu sözlüğü.
  `01`, `02`, `10`, `14`, `16`, `18`, `31`, `90` ve diğer kodlar tür/yön olarak eşlenir.
- `@tabulith/profile-telecom-tr`: `turkcell-tr-pdf` profili.
  - `dd/MM/yyyy HH:mm:ss` tarih biçimi, saniye cinsinden süre.
  - `TİP`, `ARAYAN`, `ARANAN`, `YÖNLENDİRME`, `TARİH/SAAT`, `SÜRE` sütunları.
- `@tabulith/adapter-pdf`: sayfa başlığı sonraki sayfalara taşınıyor.
- `@tabulith/adapter-pdf`: `YÖNLENDİRME` gibi boş sütunlarda eksik hücre, tarih/numara/süre
  içeriğine göre hizalanıyor.
- `@tabulith/adapter-pdf`: bilgi, lejant ve sayfa altbilgisi satırları veri sayılmıyor.
- `@tabulith/parser-core`: yön sütunu boşsa tip kodundan yön çıkarılıyor.
- Sentetik `fixtures/golden/operators/turkcell-tr-pdf.pdf` fixture'ı ve Chromium E2E
  senaryosu.

## Doğrulama

Gerçek/anonimleştirilmiş örneklerle yerel doğrulama yapıldı:

- Vodafone XLSX: **380 kayıt**, tarih/numara/süre ve `01`/`31` tip kodları doğru.
- Turkcell PDF: **93 kayıt** (sayfa 1-3), başlık taşıma ve eksik `YÖNLENDİRME` hücresi
  hizalaması ile.

Gerçek dosyalar repoya eklenmedi; testlerde yalnız sentetik fixture kullanıldı. Taranmış
sayfalar OCR olmadan atlanır.

## Paket sürümleri

- `@tabulith/adapter-pdf` 1.1.0
- `@tabulith/parser-core` 1.2.1
- `@tabulith/profile-telecom-tr` 1.4.0
- `@tabulith/adapter-xlsx` 1.1.3
- `@tabulith/adapter-zip` 1.0.4
- Diğer SDK paketleri Changesets tarafından yükseltilen sürümlerini kullanır.
- Uygulama sürümü 1.1.6.

## Not

Operatör profilleri sentetiktir; gerçek döküm için kaynak dokümanıyla doğrulama gerekir.
Şifreli XLS (BIFF `FILEPASS`) desteği bu sürümde de yoktur.
