# Tabulith

Tabulith, operatör dökümü dosyalarını **cihazda** yapılandırılmış ve doğrulanabilir kayıtlara
dönüştüren yerel-öncelikli bir PWA ve TypeScript SDK ailesidir.

> **Canlı uygulama:** https://azmisahin-gov.github.io/tabulith/
>
> **Durum:** CSV, XLSX, XLS (BIFF8), metin tabanlı PDF, taranmış PDF/OCR, ZIP, şifreli PDF
> ve şifreli ZIP (ZipCrypto/AES) uçtan uca test edilmiştir. OCR kayıtları inceleme
> durumundadır. Şifreli XLSX/XLS bu sürümde desteklenmez.

## İlkeler

- Dosyalar, telefon numaraları ve parolalar sunucuya gönderilmez.
- Ham değerler normalize değerlerle ezilmez.
- Belirsiz veri tahmin edilmez; `null`, `inceleme` veya açık hata kullanılır.
- Kaynak satırı sessizce atlanmaz; her satır manifestte muhasebeleştirilir.
- Tekrarlanan kayıtlar silinmez.
- Yalnız test edilmiş biçim ve özellikler destekleniyor olarak gösterilir.

## Hızlı başlangıç

Gereksinimler: Node.js 20.19 veya üzeri, pnpm 10.

```bash
pnpm install
pnpm dev          # geliştirme sunucusu
pnpm test         # birim ve altın testler
pnpm typecheck    # TypeScript denetimi
pnpm lint         # ESLint
pnpm build        # paketler + PWA üretim derlemesi
```

Uygulama geliştirme sunucusunda açıldıktan sonra bir CSV dosyası seçin, Türkiye telekom
genel profilini işaretleyin ve işlemi başlatın. JSONL, CSV ve manifest çıktıları cihazda
oluşturulur ve yalnız sizin başlattığınız indirme ile kaydedilir.

## Paketler

| Paket                          | Görev                                                                |
| ------------------------------ | -------------------------------------------------------------------- |
| `@tabulith/record-schema`      | Türkçe kayıt/manifest tipleri, uyarı kataloğu, dönüşüm ve doğrulama  |
| `@tabulith/parser-core`        | Adaptör orkestrasyonu, olay akışı, iptal, muhasebe, manifest         |
| `@tabulith/adapter-csv`        | CSV kodlama, ayırıcı ve mantıksal satır ayrıştırma                   |
| `@tabulith/adapter-xlsx`       | XLSX ve XLS (BIFF) çalışma sayfaları, formül önbelleği, hücre biçimi |
| `@tabulith/adapter-pdf`        | PDF.js metin katmanı, kelime koordinatları, sayfa muhasebesi, OCR    |
| `@tabulith/adapter-ocr`        | Tesseract.js motoru, dil paketi manifesti ve SHA-256 doğrulaması     |
| `@tabulith/adapter-zip`        | Güvenli ZIP açma, kota, ZipCrypto/AES ve iç içe arşiv                |
| `@tabulith/profile-telecom-tr` | Genel Türk telekom profili ve sürümlü sözlük                         |
| `@tabulith/validation`         | Kayıt, manifest ve sayım doğrulaması                                 |
| `@tabulith/export-jsonl`       | Türkçe alan adlarıyla JSONL                                          |
| `@tabulith/export-csv`         | Türkçe sütun başlıklarıyla güvenli CSV                               |
| `@tabulith/worker-protocol`    | UI ↔ Web Worker mesaj sözleşmesi                                     |

## Belgeler

- [Mimari](docs/architecture.md)
- [SDK API referansı](docs/api.md)
- [1.0.0 sürüm notları](docs/release-notes-1.0.0.md)
- [Veri şeması](docs/data-schema.md)
- [Desteklenen biçimler](docs/supported-formats.md)
- [Gizlilik](docs/privacy.md)
- [Çevrimdışı ve PWA](docs/offline-and-pwa.md)
- [Operatör profilleri](docs/operator-profiles.md)
- [Geliştirme](docs/development.md)
- [Sürüm süreci](docs/release-process.md)
- [Tarayıcı desteği](docs/browser-support.md)

## Bilinen sınırlar

- Taranmış PDF/OCR deneyseldir; dil paketleri ilk kullanımda indirilir ve tüm OCR
  kayıtları inceleme durumundadır. Metin katmanı yoksa ve OCR paketi indirilmemişse sayfa
  açık uyarıyla atlanır.
- Şifreli XLSX/XLS dosyaları açılmaz; bu kombinasyon desteklenmiyor olarak işaretlidir.
- Telefon doğrulaması yalnız Türkiye numara planı içindir; başka ülke numarası için E.164
  üretilmez.
- Profilde tanımlı saat dilimi kullanıldığında kayıt `inceleme` durumuna ayrılır.
- Kaynakta bildirilen toplam sayı okunamadığı için sayım mutabakatı çoğu işte
  `karşılaştırılamıyor` olur.
- Otomatik tarayıcı testi Chromium üzerinde çalışır; Chrome, Edge, Firefox, Safari, Android
  ve iOS gerçek cihaz matrisi henüz çalıştırılmamıştır.
- PDF tablo çıkarımı metin katmanındaki koordinatlara dayanır; hücre sınırları çizgiyle
  belirtilmeyen ve tüm satırı tek metin bloğu olarak yazan PDF'lerde sütun belirsizliği
  `PDF_COLUMN_UNCERTAIN` uyarısıyla raporlanır.

## Lisans

Apache License 2.0. Ayrıntı için [LICENSE](LICENSE).
