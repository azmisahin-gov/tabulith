# @tabulith/adapter-zip

ZIP arşivlerini güvenli kota ve yol denetimleriyle açar.

- Üye yollarında `..`, mutlak yol, sürücü harfi ve ters bölü kaçışı reddedilir.
- Üye sayısı, tek üye boyutu, toplam açılmış boyut, sıkıştırma oranı ve iç içe derinlik
  merkezi `ProcessingLimits` değerleriyle sınırlanır.
- ZipCrypto ve WinZip AES parola doğrulaması `@zip.js/zip.js` tarafından yapılır; yanlış
  parola ile desteklenmeyen şifreleme ayrı hata kodlarıdır.
- CSV, XLSX, XLS ve PDF üyeleri ilgili adaptörlere devredilir; her üye ayrı kaynak birimi
  olarak muhasebeleştirilir.
- Desteklenmeyen üye sessizce atlanmaz; `ARCHIVE_MEMBER_UNSUPPORTED` uyarısıyla raporlanır.
