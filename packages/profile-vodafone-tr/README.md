# @tabulith/profile-vodafone-tr

Vodafone TR arama dökümü (XLSX) için yayımlanabilir Tabulith operatör profili.

## Durum: tam doğrulandı (`level: "full"`)

Profil, şifreli bir Vodafone XLSX dökümünün **şifresiz yerel kopyasından** üretilen yapı
raporundan (rapor sürümü 1.0.0) ve belge sahibinin verdiği TİP kod lejantı, süre biçimi,
tarih sırası ve saat dilimi teyidinden türetildi. Paket ham değer içermez: telefon numarası,
isim, IMEI/IMSI, konum, mesaj içeriği, kaynakta bildirilen kayıt sayısı ve rapordaki maskeli
değerler pakete yazılmaz.

Doğrulanan alanlar:

- Sütun başlıkları ve görsel sıra: `Sıra`, `Tip`, `Arayan`, `Aranan`, `Tarih-zaman`, `Süre`.
  `Sıra` yalnız kayıt sırasıdır ve eşlenmez.
- Başlık 3. satırdadır; 1-2. satırlar metadata ve birleşik hücrelerdir, veri sayılmaz.
- Tarih/saat biçimi `dd/MM/yyyy HH:mm:ss`; gün/ay/yıl sırası doğrulandı.
- `durationFormat: "seconds"`; `Süre` sütunu tamsayı saniyedir.
- TİP kod lejantı: `01` = VODAFONE ÇIKIŞLI ARAMA (ses, giden), `31` = VODAFONE ÇIKIŞLI SMS
  (SMS, giden).
- `footerPatterns`: `vodafone çıkışlı arama`, `vodafone çıkışlı sms`. Lejant satırları veri
  sayılmaz.
- Saat dilimi `Europe/Istanbul`, `timezoneSource: "user"`: belgede saat dilimi satırı yoktur,
  değer kullanıcı teyidiyle kullanılır. Kayıtlar engelleyici olmayan `TIMEZONE_USER_CONFIRMED`
  bilgi kodunu taşır; doğru sınıflandırılan kayıtlar `sorunsuz` kalır.
- Tek çalışma sayfası, `A1:F5259`; bütün hücreler metin biçimindedir.
- Yalnız `.xlsx` biçimi test edildi (`testedFormats: ["xlsx"]`): şifresiz ve OOXML Agile
  şifreli sentetik fixture'lar.

Geçici (doğrulanmayı bekleyen) tek alan:

- `reportedCountLabel`: Belgede bildirilen toplam satırı yoktur. Alan `null` kalır; bildirilen
  sayı okunmaz ve manifest `sayim_mutabakati` değeri `karsilastirilamiyor` olur.

Lejantta bulunmayan bir TİP kodu görülürse tür ve yön `bilinmiyor` kalır, kayıt `inceleme`
durumuna ayrılır. Kod uydurulmaz.

## Şifreleme

Belge OOXML (`.xlsx`) olduğu için Agile ve Standard şifreleme desteklenen kapsamdadır.
Eski `.xls` + BIFF `FILEPASS` biçimi desteklenmez; XLSX adaptörü bu dosyayı
`ENCRYPTION_UNSUPPORTED` ile açıkça reddeder, parola doğru olsa bile destek varmış gibi
davranmaz. Profil yalnız `.xlsx` biçimini bildirir.

## Kullanım

```ts
import { createParser, bytesInputSource } from "@tabulith/parser-core";
import { xlsxAdapter } from "@tabulith/adapter-xlsx";
import { vodafoneTrXlsxProfile } from "@tabulith/profile-vodafone-tr";

const parser = createParser({ adapters: [xlsxAdapter] });
const run = await parser.createRun({
  input: bytesInputSource("vodafone.xlsx", bytes),
  profile: vodafoneTrXlsxProfile,
  ...(sifreliyse ? { password: parola } : {}),
});
```

## Sentetik fixture'lar

- `src/fixture.ts`: şifresiz sentetik XLSX üreticisi (metadata, başlık, boş hücre, `01`/`31`
  kodları, bilinmeyen kod `99`, `kod:açıklama` lejant satırları). Bütün numaralar `0555`
  sentetik aralığındadır.
- `fixtures/vodafone-sentetik-sifreli.xlsx`: aynı içeriğin OOXML Agile (AES-256-CBC +
  SHA-512, 100.000 spin) şifreli kopyası. Sentetik parola `sentetik-vodafone-parola` olup
  testlerde açıkça tanımlıdır; gerçek belge parolası değildir.

Şifreli fixture, depo kökündeki genel üretici ile yeniden üretilir:

```bash
node scripts/generate-encrypted-xlsx.mjs \
  --input sifresiz.xlsx \
  --output packages/profile-vodafone-tr/fixtures/vodafone-sentetik-sifreli.xlsx \
  --password "sentetik-vodafone-parola"
```

## Sınırlar

- Profil yalnız `.xlsx` biçiminde test edildi; `.xls`, CSV, PDF ve ZIP kapsam dışıdır.
- Saat dilimi kaynakta yoktur; kullanıcı teyidi bilgi koduyla (`TIMEZONE_USER_CONFIRMED`)
  raporlanır. Profil varsayımı yapılmadığı için kayıtlar bu nedenle incelemeye alınmaz.
- Bildirilen kayıt sayısı satırı olmadığı için `sayim_mutabakati` değeri
  `karsilastirilamiyor` olur.
