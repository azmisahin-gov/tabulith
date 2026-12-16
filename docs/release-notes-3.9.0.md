# Tabulith 3.9.0 sürüm notları

Bu sürüm çoklu profil işlemeyi, tekrar/benzerlik taksonomisini ve PDF sayfa sınırı
birleştirmesini SDK düzeyinde tamamlar.

## Çoklu profil (P0-1)

- `ParserRunOptions.profileResolver` eklendi. Arşiv (ZIP) adaptörü her üye için biçim
  bazlı profil çözümü yapar; `createFormatProfileResolver()` hazır çözümleyici sunar.
- Manifest yeni alanlar taşır: `profil_karmasik` ve `kullanilan_profiller`. Her kaynak
  birimi `profil_kimligi`/`profil_surumu` yazar. Aynı ZIP içinde farklı operatör
  dosyaları doğru profille işlenir.
- Uygulama katmanı dosya bazında profil seçebilir; SDK tek dosya için tek profil
  sözleşmesini korur, çoklu dosya orkestrasyonu çağıran taraftadır.

## Tekrar/benzerlik taksonomisi (P0-2)

- Yeni kodlar: `SAME_TIME_DIFFERENT_PARTY`, `SAME_TIME_DIFFERENT_DURATION`,
  `NEAR_DUPLICATE_ROW`, `RAPID_REPEAT`, `OVERLAPPING_CALL`, `PAGE_BOUNDARY_FRAGMENT`.
  `DUPLICATE_ROW` korunur.
- `SIMILARITY_CATALOG` her kod için Türkçe başlık, açıklama, öneri, önem derecesi ve
  engelleyici kararı taşır. `PAGE_BOUNDARY_FRAGMENT` dışındaki kodlar engelleyici
  değildir; kayıtlar silinmez ve sayım muhasebesi değişmez.
- `parser-core` yeni `similarity` olayıyla çiftleri `complete` olayından önce bildirir.
  `analyzeSimilarity()` ve `applySimilarityGroups()` yardımcıları dışa açıldı.
- Kayıtlara `tekrar_grubu_id` eklendi; çiftin iki tarafı da aynı gruba girer.
  `ExportRecord.tekrar_grubu_id` ve CSV çıktısında `tekrar_grubu_id` sütunu vardır.

## PDF sayfa sınırı (P1-1)

- PDF adaptörü sayfa sonundaki eksik kaydı bekletir ve sonraki sayfanın ilk adayıyla
  karşılaştırır. Yalnız tek ve çelişkisiz aday birleştirilir.
- Birleştirilen kayıt `kaynak.parca_konumlari` ile bütün kaynak konumlarını korur; devam
  satırı muhasebede `PAGE_BOUNDARY_MERGED` olarak sayılır.
- Birleştirme belirsizse kayıt `PAGE_BOUNDARY_FRAGMENT` ile incelemeye alınır.

## Profil önerisi (P1-3)

- `scoreHeaderPreview()` başlık önizlemesinden 0–1 arası profil uyum puanı üretir.
  Puan bir destek iddiası değil, profiller arasında karşılaştırma ölçüsüdür.

## Paket sürümleri

- `@tabulith/record-schema` 1.5.0 (şema ve manifest 1.3.0)
- `@tabulith/parser-core` 1.8.0
- `@tabulith/adapter-pdf` 1.4.0
- `@tabulith/adapter-zip` 1.2.0
- `@tabulith/worker-protocol` 1.2.0
- `@tabulith/validation` 1.1.0

## Uyumluluk

- Dışa aktarma şeması 1.3.0'dır: `tekrar_grubu_id` zorunlu (null olabilir),
  `kaynak.parca_konumlari` isteğe bağlıdır. 1.2.0 kayıtlarını okuyan tüketiciler
  alan eklemeleri nedeniyle güncellenmelidir.
- Manifest 1.3.0'dır: `profil_karmasik`, `kullanilan_profiller` ve
  `ozet.tekrar_grubu_sayisi` eklenmiştir.
