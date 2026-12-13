# Gizlilik

## Yerel işleme

- Dosya byte'ları tarayıcı dışına gönderilmez.
- Dosya yükleme endpoint'i yoktur.
- Analitik, telemetri, reklam, heatmap, oturum kaydı ve bulut OCR kullanılmaz.
- Çalışma zamanında harici CDN'den JS, WASM veya font indirilmez.

## Parolalar

Parola yalnız işlem anında kullanılır. Log, URL, `localStorage`, IndexedDB, manifest ve çıktı
içine yazılmaz. Parola kırma, sözlük saldırısı veya koruma atlatma yapılmaz.

## Depolama

- Ham kayıtlar varsayılan olarak kalıcı depoya yazılmaz.
- `IndexedDB` yalnız tercih, dil ve doğrulanmış statik dil paketleri için kullanılabilir.
- Service worker cache'ine kullanıcı dosyası, parola, kayıt veya dışa aktarma dosyası konmaz.
- Tarayıcı depolaması kullanıcı veya tarayıcı tarafından silinebilir; tek kopya olarak
  kullanılmamalıdır.

## Çıktılar

JSONL/CSV/manifest telefon numarası ve iletişim verisi içerebilir. İndirme öncesinde
kullanıcıya hassas veri uyarısı gösterilir. Çıktının saklanması ve paylaşılması kullanıcının
sorumluluğundadır.

## Hash

SHA-256 bütünlük denetimi içindir. Dosyanın kaynağını, tarih boyunca değişmediğini veya
hukuki geçerliliğini tek başına ispatlamaz.
