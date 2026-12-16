# Tabulith 3.8.0 sürüm notları

Bu sürüm, iki uygulamanın (Tabulith Kayıtlar ve Tabulith Bilirkişi) çıktıları arasındaki
mutabakat ve maskeleme farklarını giderir.

## Öne çıkanlar

- Manifest artık kaynakta bildirilen kayıt sayısını (`bildirilen_kayit_sayisi`), kapsamını
  (`bildirim_kapsami`), reddedilen adayları, tekrar adaylarını ve bilgi/engelleyici uyarı
  sayılarını ayrı alanlarla taşır.
- Aynı dosya/arşiv üyesi/çalışma sayfası içindeki tekrar eden kayıtlar `DUPLICATE_ROW`
  bilgi koduyla işaretlenir; kayıt silinmez. Sayfa sınırı tekrarları da yakalanır.
- Dosya, arşiv üyesi ve çalışma sayfası adlarındaki telefon benzeri numaralar
  maskelenebilir (`maskSourceNames`). CSV/JSONL çıktılarında `kaynak_adi_maskelendi`
  alanı bulunur.
- PWA özeti reddedilen, tekrar adayı, bilgi/engelleyici uyarı ve kaynakta bildirilen
  kayıt sayılarını ayrı gösterir; kaynak birim tablosu toplam satırıyla birlikte
  ham satır − kayıt farkını verir.

## Paket sürümleri

- `@tabulith/record-schema` 1.4.0
- `@tabulith/parser-core` 1.7.0
- `@tabulith/adapter-csv` 1.1.1
- `@tabulith/adapter-xlsx` 1.3.1
- `@tabulith/adapter-pdf` 1.3.1
- `@tabulith/adapter-zip` 1.1.1
- `@tabulith/profile-turkcell-tr` 1.2.1
- `@tabulith/profile-vodafone-tr` 1.1.2
- `@tabulith/validation` 1.0.4
- `@tabulith/export-csv` 1.2.0
- `@tabulith/export-jsonl` 1.2.0
- `@tabulith/worker-protocol` 1.1.2
