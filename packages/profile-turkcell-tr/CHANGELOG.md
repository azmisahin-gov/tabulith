# Değişiklik Günlüğü — @tabulith/profile-turkcell-tr

## 1.2.3

### Patch Changes

- @tabulith/parser-core@1.8.1

## 1.2.0 — 2026-12-16

### Değişti

- TİP `10` (Telefon) ve `90` (SMS) kodlarına giden yönü eklendi (belge sahibi teyidi; bu
  döküm türünde `ARAYAN` = sorgulanan MSISDN).
- `30` ve `80` yönsüz bırakıldı; görülürlerse inceleme üretir.

## 1.1.0 — 2026-12-15

### Eklendi

- Doğrulama düzeyi `full`: sütun başlıkları ve TİP kod lejantı belgeyle doğrulandı.
- Görsel sütun sırası: `TİP`, `ARAYAN`, `ARANAN`, `YÖNLENDİRME`, `TARİH/SAAT`, `SÜRE`.
- 40 kodluk TİP sözlüğü (10–138, MMS 50–55) ve açıklamasında geçen yön eşlemesi.
- `timezoneSource: "source"` (belge `Zaman Dilimi: Europe/Istanbul` bildirir).
- `reportedCountLabel` ile kaynakta bildirilen kayıt sayısı okunur; sayım mutabakatı hesaplanır.
- Metadata, bölüm ve lejant satırları için altbilgi desenleri.

### Değişti

- Sayısal olmayan sözcük kodları sözlükten çıkarıldı; lejant sayısal kodlardan oluşur.
- Altın testler yeni sütun düzeni, kod eşlemesi, boş `YÖNLENDİRME` ve mutabakat için güncellendi.

## 1.0.0 — 2026-12-15

### Eklendi

- Turkcell PDF arama dökümü profili (`turkcell-tr-pdf`) ve sürümlü kod sözlüğü.
- Yapı raporundan doğrulanan tarih/saat biçimi, sayfa düzeni, başlık tekrarı davranışı,
  bilgi/lejant ve "kayıt bulunamadı" satırı desenleri.
- `turkcellTrPdfVerification` ile doğrulanan ve geçici alanların makine tarafından
  okunabilir ayrımı.
- Sentetik PDF fixture üreticisi ve altın testler: eksik hücre, tekrarlanan başlık,
  bilinmeyen sayısal kod, tarih aralıklı bilgi satırı ve sayım muhasebesi.

### Notlar

- Sütun başlıkları ve sayısal kod sözlüğü yapı raporunda bulunmadığı için geçicidir;
  sayısal kodlar eşlenmez ve kayıtlar inceleme durumuna ayrılır.
