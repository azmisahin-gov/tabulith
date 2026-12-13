# Tabulith 1.1.3 sürüm notları

## Eklendi

- `@tabulith/parser-core`: Fatal hata veya iptal durumunda kısmi kaynak muhasebesini ve
  hataları taşıyan `manifest` olayı. Başarılı işlerde `complete` olayı değişmeden kalır.
- `@tabulith/worker-protocol`: `manifest` yanıt iletisi.
- Arayüzde başarısız veya iptal edilen işlerin kısmi manifesti indirilebiliyor. JSONL ve
  CSV indirme düğmeleri de bu durumlarda kullanılabilir; üretilen kayıt yoksa boş çıktı
  oluşur.

## Düzeltildi

- Bilinmeyen operatör profili artık sessizce `null` profile düşürülmüyor;
  `PROFILE_UNKNOWN` hatasıyla açıkça raporlanıyor.
- Fatal hata ve iptal yollarında mevcut kaynak birimi finalize ediliyor; kaynak satırı
  muhasebesi ve muhasebe uyuşmazlıkları manifestte görünüyor.
- `@tabulith/adapter-xlsx` test kapsamı genişletildi: eksik ve yinelenen başlık, belirsiz
  başlık satırı, olası baştaki sıfır kaybı, satır/sütun sınırları ve profil yokluğu.
- PDF testleri standart yazı tipi yolunu sağlayarak PDF.js uyarı gürültüsünü kaldırdı.
- `PARSER_VERSION` 1.2.0'a yükseltildi; altın manifestler buna göre güncellendi.

## Paket sürümleri

- `@tabulith/parser-core` 1.2.0
- `@tabulith/worker-protocol` 1.1.0
- `@tabulith/record-schema` 1.0.2
- `@tabulith/adapter-csv` 1.0.2
- `@tabulith/adapter-pdf` 1.0.2
- `@tabulith/adapter-xlsx` 1.1.2
- `@tabulith/adapter-zip` 1.0.3
- `@tabulith/export-csv` 1.0.2
- `@tabulith/export-jsonl` 1.0.2
- `@tabulith/profile-telecom-tr` 1.1.2
- `@tabulith/validation` 1.0.2
- `@tabulith/adapter-ocr` 1.0.1 (değişmedi)
- Uygulama sürümü 1.1.3.

## Doğrulama

Yerel doğrulama hattı geçti: biçim, lint, tip denetimi, 177 birim/altın testi, kapsam
eşikleri, üretim derlemesi, paket sınırı, fixture gizliliği, paket içeriği, harici SDK
tüketicisi, SDK pilotu, yayın hazırlığı ve Chromium uçtan uca testi (başarısız iş
manifesti dahil).

## Not

npm registry'ye gerçek yayın `NPM_PUBLISH_ENABLED=true` olana kadar kapalıdır. GitHub
Release ve Pages dağıtımı ayrı iş akışlarıyla yürür.
