# Tabulith

Tabulith, operatör dökümü dosyalarını **cihazda** yapılandırılmış ve doğrulanabilir kayıtlara
dönüştüren yerel-öncelikli bir PWA ve TypeScript SDK ailesidir.

> **Canlı uygulama:** https://azmisahin-gov.github.io/tabulith/
>
> **Sürüm:** 3.8.1
>
> **Durum:** CSV, XLSX, şifreli XLSX/OOXML (Agile/Standard), XLS (BIFF8), metin tabanlı PDF,
> taranmış PDF/OCR, ZIP, şifreli PDF ve şifreli ZIP (ZipCrypto/AES) Chromium uçtan uca
> testinden geçmiştir. OCR kayıtları inceleme durumundadır. CryptoAPI/RC4 ve şifreli XLS
> desteklenmez. Turkcell PDF profili **tam doğrulanmıştır**: sütun başlıkları ve TİP kod
> lejantı belgeyle eşleşir, saat dilimi kaynaktan okunur ve bildirilen kayıt sayısı
> doğrulanır. Yönü açıklamasında belirtilmeyen kodlar `bilinmiyor` kalır ve incelemeye ayrılır.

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

| Paket                           | Görev                                                              |
| ------------------------------- | ------------------------------------------------------------------ |
| `@tabulith/record-schema`       | Türkçe kayıt/manifest tipleri, maskeleme, katalog ve doğrulama     |
| `@tabulith/parser-core`         | Adaptör orkestrasyonu, olay akışı, önizleme, iptal ve manifest     |
| `@tabulith/adapter-csv`         | CSV kodlama, ayırıcı ve mantıksal satır ayrıştırma                 |
| `@tabulith/adapter-xlsx`        | XLSX/XLS (BIFF) çalışma sayfaları, şifreli OOXML, formül önbelleği |
| `@tabulith/adapter-pdf`         | PDF.js metin katmanı, kelime koordinatları, sayfa muhasebesi, OCR  |
| `@tabulith/adapter-ocr`         | Tesseract.js motoru, dil paketi manifesti ve SHA-256 doğrulaması   |
| `@tabulith/adapter-zip`         | Güvenli ZIP açma, kota, ZipCrypto/AES ve iç içe arşiv              |
| `@tabulith/profile-turkcell-tr` | Turkcell PDF arama dökümü profili; tam doğrulandı                  |
| `@tabulith/profile-vodafone-tr` | Vodafone TR XLSX arama dökümü profili; tam doğrulandı              |
| `@tabulith/test-profile`        | Yalnız testler için private sentetik profil; yayımlanmaz           |
| `@tabulith/validation`          | Kayıt, manifest ve sayım doğrulaması                               |
| `@tabulith/export-jsonl`        | Türkçe alan adlarıyla JSONL ve isteğe bağlı maskeleme              |
| `@tabulith/export-csv`          | Türkçe sütun başlıklarıyla güvenli CSV ve isteğe bağlı maskeleme   |
| `@tabulith/worker-protocol`     | UI ↔ Web Worker mesaj sözleşmesi                                   |

## Belgeler

- [Mimari](docs/architecture.md)
- [SDK API referansı](docs/api.md)
- [1.0.0 sürüm notları](docs/release-notes-1.0.0.md)
- [1.1.0 sürüm notları](docs/release-notes-1.1.0.md)
- [1.1.1 sürüm notları](docs/release-notes-1.1.1.md)
- [1.1.2 sürüm notları](docs/release-notes-1.1.2.md)
- [1.1.3 sürüm notları](docs/release-notes-1.1.3.md)
- [1.1.4 sürüm notları](docs/release-notes-1.1.4.md)
- [1.1.5 sürüm notları](docs/release-notes-1.1.5.md)
- [1.1.6 sürüm notları](docs/release-notes-1.1.6.md)
- [1.2.0 sürüm notları](docs/release-notes-1.2.0.md)
- [3.1.0 sürüm notları](docs/release-notes-3.1.0.md)
- [3.2.0 sürüm notları](docs/release-notes-3.2.0.md)
- [3.6.0 sürüm notları](docs/release-notes-3.6.0.md)
- [3.7.0 sürüm notları](docs/release-notes-3.7.0.md)
- [3.7.1 sürüm notları](docs/release-notes-3.7.1.md)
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
- Şifreli XLSX/OOXML Agile ve Standard kombinasyonları desteklenir; CryptoAPI/RC4 ve BIFF
  `FILEPASS` şifrelemesi desteklenmez. Şifreli `.xls` dosyası `ENCRYPTION_UNSUPPORTED`
  hatasıyla açıkça reddedilir; parola doğru olsa da destek varmış gibi davranılmaz.
- Yayımlanan operatör profilleri: `@tabulith/profile-turkcell-tr` 1.2.0 (**tam doğrulandı**)
  ve `@tabulith/profile-vodafone-tr` 1.1.1 (**tam doğrulandı**). Turkcell PDF profilinde
  sütun başlıkları (TİP, ARAYAN, ARANAN, YÖNLENDİRME, TARİH/SAAT, SÜRE), TİP kod lejantı ve
  `Zaman Dilimi: Europe/Istanbul` belgeyle eşleşir. YÖNLENDİRME sütunu belgede boştur; yön
  yalnız TİP kodu açıklamasından çıkarılır. Açıklaması yön belirtmeyen kodlarda yön
  `bilinmiyor` kalır ve kayıt `inceleme` durumuna ayrılır.
- Vodafone TR XLSX profilinde sütun başlıkları, TİP kod lejantı (`01` ses/giden, `31`
  SMS/giden), saniye cinsinden süre ve `dd/MM/yyyy HH:mm:ss` tarih sırası doğrulandı.
  Lejantta bulunmayan kodlar tür ve yön `bilinmiyor` olarak `inceleme` durumuna ayrılır.
  Belgede saat dilimi satırı yoktur; `Europe/Istanbul` kullanıcı teyidiyle kullanılır
  (`timezoneSource: "user"`). Kayıtlar engelleyici olmayan `TIMEZONE_USER_CONFIRMED` bilgi
  kodunu taşır ve doğru sınıflandırıldıklarında `sorunsuz` kalır.
  Bildirilen toplam satırı olmadığı için `sayim_mutabakati` karşılaştırılamaz. Profil yalnız
  `.xlsx` biçiminde test edildi; `.xls` biçimi `testedFormats` dışındadır.
- `@tabulith/test-profile` yalnız testlerde kullanılan private bir fixture’dır; ürün profili
  değildir ve yayımlanmaz.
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
- İş süresince kayıtlar indirme oluşturulana kadar tarayıcı belleğinde tutulur; `maxRecords`
  sınırına yakın işlerde bellek baskısı oluşabilir. Başarısız veya iptal edilen işlerde
  kısmi kaynak muhasebesi manifest olarak indirilebilir.

## Lisans

Apache License 2.0. Ayrıntı için [LICENSE](LICENSE).
