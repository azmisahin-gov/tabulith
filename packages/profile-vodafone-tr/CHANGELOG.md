# Değişiklik Günlüğü — @tabulith/profile-vodafone-tr

## 1.0.0 — 2026-12-16

### Eklendi

- Vodafone TR arama dökümü (XLSX) profili: `vodafone-tr-xlsx`.
- Sütun eşlemesi: `Tip` → tür kodu, `Arayan`, `Aranan`, `Tarih-zaman` → başlangıç zamanı,
  `Süre` → süre. `Sıra` sütunu yalnız kayıt sırasıdır ve eşlenmez.
- `headerRow: 3`; 1-2. satırlar metadata ve birleşik hücreler olarak veri sayılmaz.
- `dd/MM/yyyy HH:mm:ss` tarih/saat biçimi ve `Europe/Istanbul` saat dilimi
  (`timezoneSource: "profile"`).
- `testedFormats: ["xlsx"]`; yalnız gerçekten test edilen biçim bildirilir.
- Şifresiz ve OOXML Agile şifreli sentetik XLSX fixture'ları; boş hücre, bilinmeyen kod,
  lejant ve toplam satırı senaryoları.
- Altın testler: sütun eşlemesi, boş hücre kaydırması, kod uydurmama, satır muhasebesi,
  şifreli dosya çözme, yanlış/eksik parola.

### Notlar

- Doğrulama düzeyi `structure`: yapı raporunda TİP kod lejantı, süre biçimi, saat dilimi
  satırı ve bildirilen kayıt sayısı satırı yok. Bu alanlar `provisional` listesinde işaretlendi.
- Kod sözlüğü bilinçli olarak boştur; kayıtlar tür ve yön `bilinmiyor` olarak `inceleme`
  durumuna ayrılır.
- `durationFormat` `null`: süre değeri okunmaz, ham değer korunur (`DURATION_AMBIGUOUS`).
