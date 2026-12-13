# Tabulith 1.1.5 sürüm notları

## Eklendi

- `@tabulith/profile-telecom-tr`: `vodafone-tr-standart` profili.
  - `Standart_Provisioning` XLSX düzeni: 1-2. satırlar rapor metadata'sı, 3. satır başlık
    (`Sıra | Tip | Arayan | Aranan | Tarih-zaman | Süre`), veri 4. satırdan başlar.
  - `dd/MM/yyyy HH:mm:ss` tarih biçimi ve saniye cinsinden süre.
  - Dosyadaki lejantta doğrulanan `01` (çıkışlı arama) ve `31` (çıkışlı SMS) tip kodları.
  - Lejant satırları altbilgi olarak muhasebeleştirilir; kayıt sayılmaz.
- Web uygulamasında beş profil seçilebiliyor.
- Sentetik `fixtures/golden/operators/vodafone-tr-standart.xlsx` fixture'ı.
- Chromium uçtan uca testine Vodafone Standart profili senaryosu eklendi.

## Değişti

- `@tabulith/profile-telecom-tr` 1.3.0 sürümüne yükseltildi.
- Uygulama sürümü 1.1.5.

## PDF notu

Turkcell PDF örneklerinde sayfa başlığı sonraki sayfalarda tekrarlanmıyorsa ve sayfalar
taranmışsa adaptör `NOT_A_TABLE` ve `PDF_NO_TEXT_LAYER` uyarılarıyla sayfayı atlar. Bu
sürümde Turkcell PDF düzeni için destek iddiası eklenmemiştir; çok sayfalı başlık taşıma ve
taranmış sayfa OCR'ı ayrı bir çalışma gerektirir.

## Doğrulama

Yerel doğrulama hattı geçti: biçim, lint, tip denetimi, birim/altın testleri, kapsam
eşikleri, üretim derlemesi, paket sınırı, fixture gizliliği, paket içeriği, harici SDK
tüketicisi, SDK pilotu, yayın hazırlığı ve Chromium uçtan uca testi (Vodafone Standart
profili dahil).

## Not

`vodafone-tr-standart` doğrulanmamış anonim bir örnekten türetilen yapıyı temel alır;
yalnız `01` ve `31` tip kodları eşlenmiştir. Diğer kodlar `bilinmiyor` olur ve kayıt
`inceleme` durumuna ayrılır. Gerçek döküm için kaynak dokümanıyla doğrulama gerekir.
