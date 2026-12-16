# Değişiklik Günlüğü — @tabulith/profile-vodafone-tr

## 1.1.4

### Patch Changes

- @tabulith/parser-core@1.8.1

## 1.1.1 — 2026-12-16

### Düzeltildi

- Kullanıcı teyitli saat dilimi artık varsayım sayılmıyor. `timezoneSource: "user"` için motor
  `TIMEZONE_ASSUMED` yerine engelleyici olmayan `TIMEZONE_USER_CONFIRMED` bilgi kodunu üretir.
  Sonuç: `01` ve `31` kodlu kayıtlar `sorunsuz` kabul edilir; lejantta olmayan kodlar
  (`99` gibi) `inceleme` durumunda kalır.
- Profil notları ve doğrulama notu yeni uyarı kodunu bildirir; `timezoneSource`, saat dilimi ve
  `provisional` alanları değişmedi.

## 1.1.0 — 2026-12-16

### Eklendi

- TİP kod sözlüğü: `01` = VODAFONE ÇIKIŞLI ARAMA (ses, giden) ve `31` = VODAFONE ÇIKIŞLI SMS
  (SMS, giden). Sözlük sürümü `2.0.0`; lejantta olmayan kodlar tür ve yön `bilinmiyor` olarak
  `inceleme` durumuna ayrılır, kod uydurulmaz.
- `footerPatterns`: `vodafone çıkışlı arama` ve `vodafone çıkışlı sms` lejant satırları veri
  sayılmaz.
- Altın testler: `01`/`31` tür-yön eşlemesi, saniye süresi, gün/ay/yıl tarih sırası, lejant
  satırlarının veri sayılmaması, bilinmeyen kod (`99`), boş hücre ve şifreli/şifresiz eşitlik.

### Değişti

- `durationFormat`: `null` → `"seconds"`. Süre değeri tamsayı saniye olarak okunur;
  `DURATION_AMBIGUOUS` artık üretilmez.
- `timezoneSource`: `"profile"` → `"user"`. Belgede saat dilimi satırı yok; Europe/Istanbul
  değeri kullanıcı teyidiyle kullanılır ve kayıtlar `TIMEZONE_ASSUMED` uyarısı taşır.
- `dateFormat`/`timeFormat`/`dateTimeFormat` doğrulandı: `dd/MM/yyyy HH:mm:ss`, gün/ay/yıl.
- Doğrulama düzeyi `structure` → `full`. `provisional` listesinde yalnız `reportedCountLabel`
  kalır; bildirilen toplam satırı olmadığı için sayım mutabakatı karşılaştırılamıyor.
- Geçici genel `footerPatterns` desenleri (`lejant`, `toplam`, `tip kodu`) doğrulanmış lejant
  satırlarıyla değiştirildi.
- Sentetik fixture lejant satırları `kod:açıklama` biçimine geçti; fixture'da bildirilen
  toplam satırı yoktur. Şifreli fixture yeni içerikle yeniden üretildi.

### Notlar

- Paket ham kayıt, telefon numarası, parola veya gerçek belge sayısı içermez; fixture
  numaraları `0555` sentetik aralığındadır.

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
