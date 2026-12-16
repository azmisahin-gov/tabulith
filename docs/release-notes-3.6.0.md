# Tabulith SDK 3.6.0 sürüm notları

**Sürüm tarihi:** 16 Aralık 2026

Bu sürüm, ikinci yayımlanmış operatör profilini (Vodafone TR XLSX) ekler ve şifreli XLS
dosyalarında desteklenmeyen şifrelemenin açıkça bildirilmesini sağlar.

## Paketler

| Paket                           | Sürüm |
| ------------------------------- | ----- |
| `@tabulith/profile-vodafone-tr` | 1.0.0 |
| `@tabulith/adapter-xlsx`        | 1.3.0 |
| `@tabulith/record-schema`       | 1.3.0 |
| `@tabulith/parser-core`         | 1.6.1 |
| `@tabulith/adapter-csv`         | 1.1.0 |
| `@tabulith/adapter-pdf`         | 1.3.0 |
| `@tabulith/adapter-ocr`         | 1.0.1 |
| `@tabulith/adapter-zip`         | 1.1.0 |
| `@tabulith/profile-turkcell-tr` | 1.2.0 |
| `@tabulith/validation`          | 1.0.3 |
| `@tabulith/export-jsonl`        | 1.1.0 |
| `@tabulith/export-csv`          | 1.1.0 |
| `@tabulith/worker-protocol`     | 1.1.1 |

## Yeni: Vodafone TR XLSX profili (`level: "structure"`)

`@tabulith/profile-vodafone-tr` 1.0.0, şifreli bir Vodafone dökümünün şifresiz yerel
kopyasından üretilen yapı raporundan (rapor sürümü 1.0.0) türetildi.

Doğrulanan alanlar:

- Sütun başlıkları: `Sıra`, `Tip`, `Arayan`, `Aranan`, `Tarih-zaman`, `Süre`.
- Başlık 3. satırda; 1-2. satırlar metadata ve birleşik hücrelerdir.
- Tarih deseni `##/##/#### ##:##:##` → `dd/MM/yyyy HH:mm:ss`.
- `testedFormats: ["xlsx"]` (şifresiz ve OOXML Agile şifreli sentetik fixture'lar).

Geçici alanlar (`provisional`): `dictionary`, `dateFormat` (gün/ay sırası), `durationFormat`,
`timezone`, `footerPatterns`, `reportedCountLabel`.

Davranış:

- Kod sözlüğü bilinçli olarak boştur; TİP kod lejantı gelmediği için kod uydurulmaz. Bütün
  kayıtlar `TYPE_CODE_UNKNOWN` ve `DIRECTION_CODE_UNKNOWN` ile `inceleme` durumundadır.
- `durationFormat` `null` olduğu için süre değeri okunmaz (`DURATION_AMBIGUOUS`); ham değer
  korunur.
- Saat dilimi profil düzeyinde `Europe/Istanbul` varsayılır (`timezoneSource: "profile"`);
  kayıtlar `TIMEZONE_ASSUMED` uyarısı taşır.
- Bildirilen kayıt sayısı satırı doğrulanmadığı için `sayim_mutabakati` değeri
  `karsilastirilamiyor` olur.

Profil `full` düzeyine, TİP kod lejantı (`kod = açıklama`), süre biçimi, saat dilimi satırı
ve gün/ay sırası doğrulandığında taşınacak. Ham kayıt gönderilmesi gerekmez.

## Değişti: `@tabulith/adapter-xlsx` 1.3.0

- BIFF (XLS) `FILEPASS` kaydı, çalışma kitabı okunmadan önce algılanıyor ve dosya
  `ENCRYPTION_UNSUPPORTED` ile reddediliyor. Önceki sürümde parola verildiğinde doğru parola
  bile `WRONG_PASSWORD` olarak raporlanıyordu; bu, desteklenmeyen şifrelemenin destekleniyor
  gibi görünmesine yol açıyordu.
- Hata ayrıntısı kullanıcıya şifresiz `.xlsx` kopyası gerektiğini bildirir.

## Araçlar

- `scripts/generate-encrypted-xlsx.mjs`: herhangi bir `.xlsx` dosyasını sentetik parolayla
  ECMA-376 Agile (AES-256-CBC + SHA-512) biçiminde şifreleyen, operatör bağımsız fixture
  üreticisi. Yalnız test fixture'ı üretmek için kullanılır; üretim kodunda şifreleme yazımı
  yoktur.

## Yükseltme notları

- `.xls` dosyaları parola korumalıysa artık `WRONG_PASSWORD` değil `ENCRYPTION_UNSUPPORTED`
  döner. Uygulamalar bu kodu kullanıcıya "şifresiz XLSX kopyası gerekir" mesajıyla
  göstermelidir.
- Seçili profilin dosya biçimini destekleyip desteklemediğini `profile.testedFormats` ile
  denetleyin; desteklenmeyen biçimde profili sessizce uygulamayın.
- `@tabulith/test-profile` private test fixture'ı değişmedi ve yayımlanmaz.

## Doğrulama

- `pnpm verify`: biçim, lint, tip denetimi, kapsam, derleme, paket sınırları, fixture hassas
  veri kontrolü, paket içeriği, SDK tüketici ve pilot doğrulaması, yayın hazırlığı.
- Yeni testler: Vodafone profili altın testleri (14 test) ve şifreli XLS davranış testi.
