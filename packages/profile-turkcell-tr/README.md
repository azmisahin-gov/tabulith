# @tabulith/profile-turkcell-tr

Turkcell PDF arama dökümü için yayımlanabilir Tabulith operatör profili.

## Durum: yapı doğrulandı, sütun ve kod eşlemesi geçici

Profil, metin katmanlı ve şifresiz bir Turkcell PDF dökümünün **yapı raporundan**
(rapor sürümü 1.0.0, 2026-12-15) üretildi. Yapı raporu ham değer içermez.

Doğrulanan alanlar:

- Tarih/saat biçimi: `dd/MM/yyyy HH:mm:ss` (`##/##/#### ##:##:##` deseni).
- Belge düzeni: 37 sayfa, metin katmanı var, başlık yalnız ilk sayfada ve sonraki
  sayfalarda tekrarlanmıyor.
- Bilgi/lejant satırları: `Zaman Dilimi: ...` ve `(Gün/Ay/Yıl Saat:Dakika:Saniye)`.
- Son sayfadaki `BU ARAMA SONUCUNDA KAYITLI DATA BULUNAMADI` satırı.
- Kaynakta okunabilir toplam satırı yok; sayım mutabakatı karşılaştırılamıyor.

Geçici (doğrulanmamış) alanlar:

- `columns`: yapı raporu sütun başlığı **metinlerini** içermez; yalnız sütun x
  konumlarını içerir. Bu nedenle alan eşlemesi geçicidir.
- `dictionary`: yapı raporundaki `kod_adaylari` sayısal tür/yön kodlarını ayırt
  etmez (süre ve diğer sayısal hücrelerle karışır). Sayısal kodlar bilinçli olarak
  eşlenmez; yalnız anlamı operatörden bağımsız sözcük kodları eşlenir.
- `durationFormat`: sayısal hücrelerden `seconds` olarak çıkarım yapıldı.
- `timezone`: belge `Zaman Dilimi:` satırı bildirir, ancak değer raporda maskelidir;
  `Europe/Istanbul` varsayılır ve kayıtlar `TIMEZONE_ASSUMED` uyarısıyla `inceleme`
  durumuna ayrılır.

`turkcellTrPdfVerification` bu ayrımı makine tarafından okunabilir biçimde taşır.
Tüketici uygulama, geçici alanları kullanıcıya görünür biçimde bildirmelidir.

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
- Sütun başlıkları gerçek belgeyle doğrulanana kadar yanlış eşleme olasılığı vardır;
  her kayıt inceleme durumundadır.
- Sayısal tür/yön kodları `bilinmiyor` olur ve kayıt inceleme durumuna ayrılır.
- Profil, gerçek dökümden hiçbir ham değer, telefon numarası, IMEI/IMSI, konum veya
  mesaj içeriği içermez.
