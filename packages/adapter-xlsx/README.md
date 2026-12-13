# @tabulith/adapter-xlsx

XLSX ve XLS dosyalarını salt okunur biçimde açar.

- Tüm çalışma sayfaları işlenir; gizli sayfalar `SHEET_HIDDEN` uyarısıyla raporlanır.
- Formüller çalıştırılmaz; formül metni ve dosyada kayıtlı önbellek değeri ayrı tutulur.
- Önbellek değeri yoksa `FORMULA_CACHE_MISSING` uyarısı üretilir.
- Birleşik hücrelerde yalnız sol üst hücre değer kabul edilir.
- Sayısal hücrelerde biçimin gösterdiği baştaki sıfırlar ham değerle karşılaştırılır.
- Makrolar, harici bağlantılar ve gömülü nesneler çalıştırılmaz.

Şifreli XLSX/XLS dosyaları bu sürümde açılmaz; `ENCRYPTION_UNSUPPORTED` hatası üretilir.
