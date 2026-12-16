# @tabulith/profile-vodafone-tr

Vodafone TR arama dökümü (XLSX) için yayımlanabilir Tabulith operatör profili.

## Durum: yapı doğrulandı (`level: "structure"`)

Profil, şifreli bir Vodafone XLS/XLSX dökümünün **şifresiz yerel kopyasından** üretilen yapı
raporundan (rapor sürümü 1.0.0) türetildi. Paket ham değer içermez: telefon numarası, isim,
IMEI/IMSI, konum, mesaj içeriği, kaynakta bildirilen kayıt sayısı ve rapordaki maskeli
değerler pakete yazılmaz.

Doğrulanan alanlar:

- Sütun başlıkları ve görsel sıra: `Sıra`, `Tip`, `Arayan`, `Aranan`, `Tarih-zaman`, `Süre`.
  `Sıra` yalnız kayıt sırasıdır ve eşlenmez.
- Başlık 3. satırdadır; 1-2. satırlar metadata ve birleşik hücrelerdir, veri sayılmaz.
- Tarih deseni `##/##/#### ##:##:##` → `dd/MM/yyyy HH:mm:ss`.
- Tek çalışma sayfası, `A1:F5259`; bütün hücreler metin biçimindedir.
- Yalnız `.xlsx` biçimi test edildi (`testedFormats: ["xlsx"]`): şifresiz ve OOXML Agile
  şifreli sentetik fixture'lar.

Geçici (doğrulanmayı bekleyen) alanlar:

- `dictionary`: TİP kod lejantı gelmedi. Sözlük **bilinçli olarak boştur**; kod uydurulmaz.
  Bütün kayıtlar `TYPE_CODE_UNKNOWN` ve `DIRECTION_CODE_UNKNOWN` ile `inceleme` durumundadır.
- `durationFormat`: `Süre` sütununun biçimi raporda yok. `null` bırakıldı; süre değeri
  okunmaz (`DURATION_AMBIGUOUS`), ham değer korunur.
- `timezone`: Belge saat dilimi satırı bildirmiyor. `Europe/Istanbul` profil düzeyinde
  varsayıldı (`timezoneSource: "profile"`); kayıtlar `TIMEZONE_ASSUMED` uyarısı taşır.
- `dateFormat` (gün/ay sırası): Desen gün/ay sırasını ayırmıyor; Türkçe belge geleneğine göre
  gün/ay/yıl kabul edildi.
- `footerPatterns`: Lejant metni raporda yok; yalnız genel Türkçe tablo başlıkları taşınır.
- `reportedCountLabel`: Bildirilen kayıt sayısı satırı raporda yok; sayım karşılaştırması
  yapılmaz.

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

- `src/fixture.ts`: şifresiz sentetik XLSX üreticisi (metadata, başlık, boş hücre, bilinmeyen
  kod, lejant ve toplam satırları). Bütün numaralar `0555` sentetik aralığındadır.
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

- Kod sözlüğü boş olduğu için kayıtların türü ve yönü `bilinmiyor` kalır; bu bir hata değil,
  lejant gelene kadarki doğru davranıştır.
- Profil yalnız `.xlsx` biçiminde test edildi; `.xls`, CSV, PDF ve ZIP kapsam dışıdır.
- Bildirilen kayıt sayısı satırı doğrulanmadığı için `sayim_mutabakati` değeri
  `karsilastirilamiyor` olur.
