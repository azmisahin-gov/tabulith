# @tabulith/record-schema

Tabulith kayıt modelinin, Türkçe dışa aktarma şemasının, uyarı kataloğunun ve doğrulayıcıların tek kaynağıdır.

- SDK iç modeli İngilizce tanımlayıcılar kullanır.
- JSONL/CSV çıktısı Türkçe ASCII `snake_case` alan adları kullanır.
- İki katman arasındaki dönüşüm yalnız `toExportRecord()` üzerinden yapılır.
- `maskExportRecord()` dışa aktarma öncesi taraf ve ham veri maskelemesini tek noktada yapar.
- `veri_miktari` isteğe bağlıdır; uygulanamaz kayıtlarda alan yazılmaz.

Şema sürümü: `1.2.0`.
