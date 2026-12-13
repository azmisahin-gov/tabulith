# Tarayıcı Desteği

Henüz otomatik tarayıcı uçtan uca testi çalıştırılmamıştır. Aşağıdaki tablo hedef
matristir; “test edildi” sütunu gerçek test sonucu olmadan doldurulmaz.

| Tarayıcı                  | Hedef              | Test edildi |
| ------------------------- | ------------------ | ----------- |
| Chrome (son iki kararlı)  | Masaüstü + Android | Hayır       |
| Edge (son iki kararlı)    | Masaüstü           | Hayır       |
| Firefox (son iki kararlı) | Masaüstü           | Hayır       |
| Safari (son iki kararlı)  | Masaüstü + iOS     | Hayır       |

## Temel yol

- Dosya seçimi `<input type="file">` ve sürükle-bırak ile yapılır.
- File System Access API yalnız özellik tespitiyle ek kolaylık sağlar; temel işlev ona
  bağımlı değildir.
- PWA kurulumu desteklenmiyorsa uygulama normal web uygulaması olarak çalışır.
- Büyük dosyaların mobil cihazda işlenmesi bellek sınırlarına bağlıdır; test edilmemiş
  boyutlar destekleniyor diye duyurulmaz.
