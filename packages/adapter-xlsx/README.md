# @tabulith/adapter-xlsx

XLSX ve XLS dosyalarını salt okunur biçimde açar.

- Tüm çalışma sayfaları işlenir; gizli sayfalar `SHEET_HIDDEN` uyarısıyla raporlanır.
- Formüller çalıştırılmaz; formül metni ve dosyada kayıtlı önbellek değeri ayrı tutulur.
- Önbellek değeri yoksa `FORMULA_CACHE_MISSING` uyarısı üretilir.
- Birleşik hücrelerde yalnız sol üst hücre değer kabul edilir.
- Sayısal hücrelerde biçimin gösterdiği baştaki sıfırlar ham değerle karşılaştırılır.
- Makrolar, harici bağlantılar ve gömülü nesneler çalıştırılmaz.
- Şifreli OOXML/XLSX dosyaları Agile (AES-CBC + SHA ailesi) ve Standard (AES-128 +
  SHA-1) kombinasyonları için parola ile bellek içinde çözülür.

`createRun({ password })` ile parola işlem anında verilir. Eksik parola
`PASSWORD_REQUIRED`, yanlış parola `WRONG_PASSWORD`, desteklenmeyen algoritma
`ENCRYPTION_UNSUPPORTED` üretir. CryptoAPI/RC4 ve BIFF `FILEPASS` şifrelemesi desteklenmez.
Parola loglanmaz, manifeste ve çıktıya yazılmaz.
