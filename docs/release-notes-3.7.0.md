# Tabulith SDK 3.7.0 sürüm notları

Bu sürüm Vodafone TR XLSX profilini **yapı düzeyinden tam doğrulamaya** taşır. Ayrıştırma
çekirdeği, adaptörler, kayıt şeması ve dışa aktarma paketlerinde davranış değişikliği yoktur.

## Yeni: Vodafone TR XLSX profili tam doğrulandı (`level: "full"`)

`@tabulith/profile-vodafone-tr` 1.1.0 ile profil `level: "full"` düzeyine taşındı.
Doğrulanan alanlar:

| Alan                                           | Değer                                            |
| ---------------------------------------------- | ------------------------------------------------ |
| `dictionary`                                   | `01` = VODAFONE ÇIKIŞLI ARAMA (ses, giden)       |
|                                                | `31` = VODAFONE ÇIKIŞLI SMS (SMS, giden)         |
| `durationFormat`                               | `"seconds"` (tamsayı saniye)                     |
| `dateFormat` / `timeFormat` / `dateTimeFormat` | `dd/MM/yyyy`, `HH:mm:ss`, `dd/MM/yyyy HH:mm:ss`  |
| `timezone` / `timezoneSource`                  | `Europe/Istanbul` / `"user"` (kullanıcı teyidi)  |
| `footerPatterns`                               | `vodafone çıkışlı arama`, `vodafone çıkışlı sms` |
| `reportedCountLabel`                           | `null` (belgede bildirilen toplam satırı yok)    |

`vodafoneTrXlsxVerification.provisional` listesinde yalnız `reportedCountLabel` kalır:
belgede bildirilen toplam satırı olmadığı için sayım mutabakatı karşılaştırılamıyor ve
manifest `sayim_mutabakati` değeri `karsilastirilamiyor` olur.

## Değişen davranış

- `01` ve `31` kodları artık sırasıyla **ses/giden** ve **SMS/giden** olarak sınıflandırılır.
  `TYPE_CODE_UNKNOWN` ve `DIRECTION_CODE_UNKNOWN` uyarıları bu kayıtlarda üretilmez.
- Lejantta bulunmayan bir kod (ör. `99`) hâlâ tür ve yön `bilinmiyor` olarak `inceleme`
  durumuna ayrılır. Kod uydurulmaz.
- Süre değeri tamsayı saniye olarak okunur; `DURATION_AMBIGUOUS` artık üretilmez.
- Saat dilimi belgede yoktur; kullanıcı teyidi kullanıldığı için kayıtlar `TIMEZONE_ASSUMED`
  uyarısı taşır ve `inceleme` durumunda kalır. Bu bir hata değil, kaynakta saat dilimi
  olmadığının açık işaretidir.
- Sayfa sonundaki `01:VODAFONE ÇIKIŞLI ARAMA` ve `31:VODAFONE ÇIKIŞLI SMS` lejant satırları
  veri sayılmaz; kaynak satırı muhasebesinde altbilgi olarak raporlanır.

## Testler

- `01`/`31` kodlarının tür ve yön eşlemesi.
- Sürenin saniye olarak okunması ve ham değerin korunması.
- Gün/ay/yıl tarih sırası (`05/01/2026` ve `25/01/2026`).
- Lejant satırlarının veri sayılmaması ve satır muhasebesi.
- Bilinmeyen kod (`99`) ve boş hücre davranışı.
- OOXML Agile şifreli sentetik fixture: doğru parola, parolasız ve yanlış parola senaryoları.

## Kapsam dışı

- npm yayını bu sürümde yapılmaz; SDK tarball'ları GitHub Release artefaktı olarak üretilir.
- `.xls` (BIFF8) biçimi ve BIFF `FILEPASS` şifrelemesi desteklenmez.
