# Değişiklik Günlüğü — @tabulith/profile-turkcell-tr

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
