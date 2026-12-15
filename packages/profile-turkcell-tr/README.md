# @tabulith/profile-turkcell-tr

Turkcell PDF arama dökümü için yayımlanabilir Tabulith operatör profili.

## Durum: tam doğrulandı (`level: "full"`)

Profil, metin katmanlı ve şifresiz bir Turkcell PDF dökümünün yapı raporundan (rapor sürümü
1.0.0) ve belgenin kendi başlık satırı ile TİP kod lejantından üretildi. Paket ham değer
içermez: telefon numarası, isim, IMEI/IMSI, konum, mesaj içeriği ve kaynakta bildirilen kayıt
sayısı pakete yazılmaz.

Doğrulanan alanlar:

- Sütun başlıkları ve görsel sıra: `TİP`, `ARAYAN`, `ARANAN`, `YÖNLENDİRME`, `TARİH/SAAT`, `SÜRE`.
- Tarih/saat biçimi `dd/MM/yyyy HH:mm:ss`; süre saniye cinsinden tamsayı.
- Saat dilimi `Europe/Istanbul`, `timezoneSource: "source"` (belge `Zaman Dilimi:` satırını
  kendisi bildirir; bu nedenle `TIMEZONE_ASSUMED` üretilmez).
- TİP kod lejantı: 40 kod (10–138 ve MMS 50–55) tür ve — açıklamasında geçiyorsa — yön ile.
- Belge düzeni: 37 sayfa, başlık yalnız ilk sayfada, son sayfada `MMS detay` ve
  `BU ARAMA SONUCUNDA KAYITLI DATA BULUNAMADI` satırı.
- `YÖNLENDİRME` sütunu belgede tamamen boştur; boş hücre kaydırmaya yol açmaz.
- `reportedCountLabel` ile `Tespit edilen kayıt sayısı` okunur; manifest sayım mutabakatı
  kabul edilen + inceleme toplamıyla karşılaştırılır.

## Yön kuralı

Yön yalnız TİP kodu açıklamasında açıkça geçiyorsa atanır: "Arama" → giden, "Aranma" → gelen,
"yönlendirme" → yönlendirilen. Açıklaması yön belirtmeyen kodlarda (ör. `10`, `50`, `80`, `25`)
yön `bilinmiyor` kalır ve kayıt `inceleme` durumuna ayrılır. Bu bir hata değil, doğru
davranıştır; tahmin yapılmaz.

## Kullanım

```ts
import { createParser, bytesInputSource } from "@tabulith/parser-core";
import { createPdfAdapter } from "@tabulith/adapter-pdf";
import { turkcellTrPdfProfile } from "@tabulith/profile-turkcell-tr";

const parser = createParser({ adapters: [createPdfAdapter()] });
const run = await parser.createRun({
  input: bytesInputSource("turkcell.pdf", bytes),
  profile: turkcellTrPdfProfile,
});
```

## Sınırlar

- Yalnız metin katmanlı PDF içindir; taranmış PDF/OCR bu profille doğrulanmadı.
- Lejantta sayısal kodu olmayan bir ifade ("4,5G Şebekesinden Diğer Şebekelere (2G,3G) Geçiş")
  sözlüğe alınmadı; kodu bilinmediği için eşlenmez.
- PDF adaptörü başlığı ilk 15 satırda arar.
