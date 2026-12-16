# Tabulith 3.10.0 sürüm notları

## PWA

- **Tekrar/benzerlik görünür oldu.** Ayrıştırıcı `similarity` olayı artık Web Worker
  üzerinden arayüze taşınıyor. Kayıtlar bölümünde her kayıt için kod rozeti, kod bazlı
  filtre ve "yalnız tekrar/benzerlik işaretli kayıtlar" süzgeci vardır.
- **Çift görünümü.** Bir kaydın çifti seçildiğinde eşleşen kayıt, eşleşen/farklı alanlar ve
  zaman farkı gösterilir; iki kaydın kaynak konumu ayrı ayrı yazılır.
- **Ek tablo indirmesi.** `Tekrar/benzerlik tablosu (CSV)` çıktısı çiftleri Türkçe başlıklarla
  indirir. Maskeleme seçeneği kaynak adlarına da uygulanır.
- Kayıt listesi sayfalanır; 100 bin kayıtta DOM'a tek seferde basılmaz.

## Paketler

- `@tabulith/record-schema` 1.6.0: kullanılmayan `ROW_FRAGMENT_UNCERTAIN` uyarı kodu katalogdan
  kaldırıldı. Sayfa sınırında birleştirilemeyen parça için tek kod `PAGE_BOUNDARY_FRAGMENT`
  kullanılır.
- Bu değişikliğe bağlı olarak iç bağımlılık sürümleri yükselen paketler yama sürümü aldı:
  `parser-core` 1.8.1, `adapter-csv` 1.1.2, `adapter-xlsx` 1.3.2, `adapter-pdf` 1.4.1,
  `adapter-zip` 1.2.1, `validation` 1.1.1, `worker-protocol` 1.2.1, `export-csv` 1.3.1,
  `export-jsonl` 1.3.1, `profile-turkcell-tr` 1.2.3, `profile-vodafone-tr` 1.1.4.
- `@tabulith/adapter-ocr` 1.0.1 içeriği değişmedi.

## Uyumluluk

- Kayıt şeması, dışa aktarma şeması ve manifest alanları değişmedi (`1.3.0`).
- Kaldırılan kod hiçbir ayrıştırıcı tarafından üretilmiyordu; mevcut çıktılar etkilenmez.
