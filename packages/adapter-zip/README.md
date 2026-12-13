# @tabulith/adapter-zip

ZIP kapsayıcısını güvenli biçimde inceler ve desteklenen CSV üyelerini ayrıştırır.

- Yol kaçışı, mutlak yol, sürücü harfi ve sembolik link reddedilir.
- Üye sayısı, açılmış boyut, toplam boyut ve sıkıştırma oranı kotaları uygulanır.
- Şifreli ZIP üyeleri için parola işlem anında kullanılır; loglanmaz ve saklanmaz.
- ZipCrypto ve AES desteği `@zip.js/zip.js` tarafından sağlanır; desteklenmeyen yöntem açık hata üretir.
- Bu sürümde yalnız CSV üyeleri ayrıştırılır.
