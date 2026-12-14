# Gizlilik

## Yerel işleme

- Dosya byte'ları tarayıcı dışına gönderilmez.
- Dosya yükleme endpoint'i yoktur.
- Analitik, telemetri, reklam, heatmap, oturum kaydı ve bulut OCR kullanılmaz.
- Çalışma zamanında harici CDN'den JS, WASM veya font indirilmez. PDF.js worker'ı ve
  standart yazı tipleri uygulama paketiyle aynı origin'den sunulur.
- OCR dil modelleri yalnız kullanıcı onayıyla aynı origin'den indirilir; SHA-256 ile
  doğrulanır. OCR görüntüsü, OCR metni ve dil paketleri hiçbir uzak servise gönderilmez.
- OCR motoru ve WASM dosyaları aynı origin'den sunulur; çalışma zamanı CDN bağımlılığı
  yoktur.

## Parolalar

Parola yalnız işlem anında kullanılır. Log, URL, `localStorage`, IndexedDB, manifest ve çıktı
içine yazılmaz. Parola kırma, sözlük saldırısı veya koruma atlatma yapılmaz.

- Şifreli PDF, ZIP ve XLSX parolası UI'dan Web Worker'a tek mesajla aktarılır ve iş bitince atılır.
- Yanlış parola ayrı hata koduyla raporlanır; otomatik deneme yapılmaz.
- Şifreli OOXML/XLSX bellek içinde çözülür; düz kopya diske yazılmaz. CryptoAPI/RC4 ve BIFF `FILEPASS` şifrelemesi desteklenmez.

## Depolama

- Ham kayıtlar varsayılan olarak kalıcı depoya yazılmaz.
- `IndexedDB` yalnız tercih ve doğrulanmış statik dil paketleri için kullanılabilir.
- OCR dil paketleri ve motor dosyaları `tabulith-ocr-varliklari-v1` Cache Storage alanında
  tutulur; ham kayıt veya kullanıcı dosyası bu alana yazılmaz.
- Service worker cache'ine kullanıcı dosyası, parola, kayıt veya dışa aktarma dosyası konmaz.
- Tarayıcı depolaması kullanıcı veya tarayıcı tarafından silinebilir; tek kopya olarak
  kullanılmamalıdır.

## Çıktılar

JSONL/CSV/manifest telefon numarası ve iletişim verisi içerebilir. İndirme öncesinde
kullanıcıya hassas veri uyarısı gösterilir. Çıktının saklanması ve paylaşılması kullanıcının
sorumluluğundadır.

`@tabulith/export-jsonl` ve `@tabulith/export-csv` isteğe bağlı maskeleme sunar:

- `maskParties: true` taraf ham ve E.164 alanlarını `***` yapar; `includeRawData`
  verilmezse ham satır ve hücreleri de çıkarır.
- `includeRawData: false` ham satır ve hücreleri çıktıdan çıkarır. Ham veriyi açıkça
  isteyen kullanıcı `includeRawData: true` vermelidir.
- Maskeleme veya ham veri çıkarma açıkken `numara_maskelendi` ve `ham_veri_dahil_edildi`
  durum alanları çıktıya yazılır.

Maskeleme varsayılan olarak kapalıdır; ham veri içeren çıktı için kullanıcıya açık uyarı
gösterilmelidir.

## Hash

SHA-256 bütünlük denetimi içindir. Dosyanın kaynağını, tarih boyunca değişmediğini veya
hukuki geçerliliğini tek başına ispatlamaz.
