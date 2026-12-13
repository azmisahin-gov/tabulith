# Tabulith

Tabulith, operatör dökümü dosyalarını **cihazda** yapılandırılmış ve doğrulanabilir kayıtlara
dönüştüren yerel-öncelikli bir PWA ve TypeScript SDK ailesidir.

> **Canlı uygulama:** https://azmisahin-gov.github.io/tabulith/
>
> **Durum:** Erken geliştirme. Bu sürümde CSV, pipe-delimited metin ve CSV içeren ZIP
> (şifreli ZIP dahil, deneysel) çalışır; XLSX, XLS, PDF, şifreli XLSX/PDF ve OCR henüz
> desteklenmiyor olarak işaretlidir.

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

| Paket                          | Görev                                                               |
| ------------------------------ | ------------------------------------------------------------------- |
| `@tabulith/record-schema`      | Türkçe kayıt/manifest tipleri, uyarı kataloğu, dönüşüm ve doğrulama |
| `@tabulith/parser-core`        | Adaptör orkestrasyonu, olay akışı, iptal, muhasebe, manifest        |
| `@tabulith/adapter-csv`        | CSV kodlama, ayırıcı ve mantıksal satır ayrıştırma                  |
| `@tabulith/profile-telecom-tr` | Genel Türk telekom profili ve sürümlü sözlük                        |
| `@tabulith/validation`         | Kayıt, manifest ve sayım doğrulaması                                |
| `@tabulith/export-jsonl`       | Türkçe alan adlarıyla JSONL                                         |
| `@tabulith/export-csv`         | Türkçe sütun başlıklarıyla güvenli CSV                              |
| `@tabulith/worker-protocol`    | UI ↔ Web Worker mesaj sözleşmesi                                    |

## Belgeler

- [Mimari](docs/architecture.md)
- [Veri şeması](docs/data-schema.md)
- [Desteklenen biçimler](docs/supported-formats.md)
- [Gizlilik](docs/privacy.md)
- [Çevrimdışı ve PWA](docs/offline-and-pwa.md)
- [Operatör profilleri](docs/operator-profiles.md)
- [Geliştirme](docs/development.md)
- [Sürüm süreci](docs/release-process.md)
- [Tarayıcı desteği](docs/browser-support.md)

## Bilinen sınırlar

- CSV ve CSV içeren ZIP uçtan uca test edilmiştir. Şifreli ZIP desteği deneyseldir ve yalnız
  CSV üyelerini kapsar.
- Genel Türk telekom profili doğrulanmıştır; Turkcell, Türk Telekom, Vodafone, Telsim,
  Bimcell ve PTT Cell profilleri gerçek operatör örneğiyle doğrulanmamıştır (deneysel).
- `turkcell-tr-hackathon` profili Turkcell'in resmî hackathon README'sindeki pipe-delimited
  kolon düzenini kullanır; gerçek müşteri verisiyle doğrulanmamıştır.
- Şifreli XLSX/PDF ve XLSX/PDF ayrıştırma henüz yoktur.
- Telefon doğrulaması yalnız Türkiye numara planı içindir; başka ülke numarası için E.164
  üretilmez.
- Profilde tanımlı saat dilimi kullanıldığında kayıt `inceleme` durumuna ayrılır.
- Kaynakta bildirilen toplam sayı okunamadığı için sayım mutabakatı çoğu CSV işinde
  `karşılaştırılamıyor` olur.
- Gerçek tarayıcı/cihaz uçtan uca testleri henüz eklenmemiştir.

## Lisans

Apache License 2.0. Ayrıntı için [LICENSE](LICENSE).
