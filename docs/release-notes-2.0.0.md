# Tabulith 2.0.0 — Doğrulanmamış operatör profilleri kaldırıldı

**Sürüm:** 2.0.0
**Tarih:** 15 Aralık 2026

## Özet

Operatör adı taşıyan sentetik profiller resmî kaynak dokümanla doğrulanmadığı için SDK ve
web uygulaması yüzeyinden kaldırıldı. Yalnız operatör bağımsız `telecom-tr-genel` teknik
eşlemesi korunuyor.

## Kırıcı değişiklik

`@tabulith/profile-telecom-tr` **2.0.0** sürümüne yükseltildi. Aşağıdaki dışa aktarımlar
kaldırıldı:

- `vodafoneTrProfile`, `vodafoneTrDictionary`
- `vodafoneTrStandartProfile`, `vodafoneTrStandartDictionary`
- `turkcellTrProfile`, `turkcellTrDictionary`
- `turkcellTrPdfProfile`, `turkcellTrPdfDictionary`
- `turkTelekomTrProfile`, `turkTelekomTrDictionary`

`telecomTrProfiles` artık yalnız `telecom-tr-genel` profilini döndürür.
`findTelecomTrProfile()` kaldırılan kimlikler için `null` döndürür.

## Gerekçe

- Bu profiller resmî operatör şartnamesi değildi.
- Yalnız sentetik fixture ile doğrulanmışlardı; gerçek operatör dökümüyle eşleştikleri
  kanıtlanmamıştı.
- Operatör adı taşıyan seçenekler, doğrulanmış operatör desteği izlenimi veriyordu.
- Yeni operatör profili ancak gerçek döküm, yetkili kaynak doküman ve sütun/kod sözlüğü
  doğrulamasından sonra eklenecek.

## Neler değişti?

- Profil kayıt defteri yalnız genel teknik eşlemeyi sunuyor.
- Operatör profillerine ait fixture'lar ve altın testler kaldırıldı.
- XLSX ve PDF adaptör testleri, operatör adı taşımayan test-yerel sentetik profiller
  kullanmaya devam ediyor; böylece biçim kapsamı korunuyor.
- Web uygulaması ve SDK pilotu genel profil ile çalışıyor.
- Dokümanlar yeni duruma göre güncellendi.

## Tüketici notu

Operatör profillerini kullanan tüketiciler, kendi doğrulanmış profillerini sağlamalıdır.
`OperatorProfile` sözleşmesi değişmedi; tüketici kendi profil nesnesini oluşturup
`createRun({ profile })` çağrısına verebilir.

## Doğrulama

- Biçim, lint, typecheck, birim testleri ve üretim derlemesi.
- XLSX/PDF adaptör testleri test-yerel sentetik profillerle.
- SDK tüketici ve pilot doğrulamaları.
- Chromium uçtan uca duman testi.
