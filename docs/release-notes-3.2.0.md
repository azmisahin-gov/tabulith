# Tabulith 3.2.0 — Turkcell PDF profili tam doğrulandı

**Sürüm:** 3.2.0
**Tarih:** 15 Aralık 2026

## Özet

`@tabulith/profile-turkcell-tr` 1.1.0 ile doğrulama düzeyi `structure` → **`full`** oldu.
Sütun başlıkları, görsel sütun sırası, TİP kod lejantı, süre biçimi ve saat dilimi belgeyle
eşleşir. Kaynakta bildirilen kayıt sayısı artık okunur ve manifest sayım mutabakatı hesaplanır.

## Profil değişiklikleri

- Görsel sütun sırası: `TİP`, `ARAYAN`, `ARANAN`, `YÖNLENDİRME`, `TARİH/SAAT`, `SÜRE`.
- `YÖNLENDİRME` sütunu belgede tamamen boştur; boş hücre kaydırmaya yol açmaz.
- TİP kod lejantı: 40 kod (10–138 ve MMS 50–55), tür ve açıklamasında geçen yön ile.
- `timezoneSource: "source"`; `TIMEZONE_ASSUMED` üretilmez.
- `durationFormat: "seconds"`.
- `reportedCountLabel: "Tespit edilen kayıt sayısı"`; kaynakta bildirilen sayı pakete
  yazılmaz, yalnız okunacak etiket taşınır.
- Metadata, bölüm ve lejant satırları altbilgi desenlerine eklendi.

## Yön kuralı

Yön yalnız açıklamada açıkça geçiyorsa atanır: "Arama" → giden, "Aranma" → gelen,
"yönlendirme" → yönlendirilen. Açıklaması yön belirtmeyen kodlarda yön `bilinmiyor` kalır ve
kayıt `inceleme` durumuna ayrılır. Tahmin yapılmaz.

## SDK değişiklikleri

- `@tabulith/parser-core` 1.4.0: `OperatorProfile.reportedCountLabel` alanı ve
  `reported-count` adaptör olayı; manifest `sayim_mutabakati` hesaplaması.
- `@tabulith/adapter-pdf` 1.3.0: bildirilen sayı satırı okunur, veri sayılmaz
  (`REPORTED_COUNT`) ve mutabakat için parser'a iletilir.

## Kırıcı değişiklik

Yok. Yeni profil alanı ve adaptör olayı isteğe bağlıdır; mevcut profiller etkilenmez.

## Testler

- Profil altın testleri: 12 test. Kapsam: sentetik 8 kayıt, `14`/`18`/`40`/`26` kod eşlemesi,
  bilinmeyen `99`, belirsiz yönler, boş `YÖNLENDİRME`, metadata/lejant satırları, tekrarlanan
  başlık, sayım mutabakatı (`eslesti`) ve satır muhasebesi.
- Adaptör testleri: bildirilen sayı okunur, satır veri sayılmaz; sayı tutmazsa `farkli`.
- Biçim, lint, typecheck, tüm birim/altın testleri, kapsam eşiği, üretim derlemesi, paket
  sınırı/gizlilik/`npm pack` kontrolleri, SDK tüketici ve pilot doğrulamaları.

## Bilinen sınırlar

- Lejantta sayısal kodu olmayan "4,5G Şebekesinden Diğer Şebekelere (2G,3G) Geçiş" ifadesi
  sözlüğe alınmadı.
- Yalnız metin katmanlı PDF içindir; taranmış PDF/OCR bu profille doğrulanmadı.
- PDF adaptörü başlığı ilk 15 satırda arar.
