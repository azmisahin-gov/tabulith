# Değişiklik Günlüğü

Bütün önemli değişiklikler bu dosyada tutulur. Sürüm numaraları SemVer 2.0.0 izler.

## 1.1.0 — 2026-12-13

### Eklendi

- `@tabulith/adapter-xlsx`: OLE/CFB kapsayıcısındaki şifreli OOXML/XLSX dosyaları için
  Agile (AES-CBC + SHA ailesi) ve Standard (AES-128 + SHA-1) bellek içi şifre çözme.
  Eksik parola, yanlış parola ve desteklenmeyen algoritma ayrı hata kodlarıyla raporlanır.
- `@tabulith/profile-telecom-tr`: `vodafone-tr`, `turkcell-tr` ve `turk-telekom-tr`
  sentetik operatör profilleri ve sürümlü kod sözlükleri.
- `fixtures/golden/operators/`: her operatör profili için CSV fixture ve birebir
  karşılaştırılan `.expected.json` altın seti.
- `fixtures/golden/xlsx/sifreli-agile.xlsx` ve `sifreli-standard.xlsx` sentetik şifreli
  XLSX fixture'ları.
- `pnpm release:sdk` ile SDK tarball artefaktları, `sdk-release.json` ve `SHA256SUMS`.
- `examples/sdk-pilot` ve `pnpm verify:sdk-pilot` ile tarball iç entegrasyon pilotu.

### Değişti

- `@tabulith/adapter-xlsx` 1.1.0, `@tabulith/profile-telecom-tr` 1.1.0 ve bağımlılık
  nedeniyle `@tabulith/adapter-zip` 1.0.1 sürümüne taşındı.
- Şifreli XLSX/XLS satırı destek matrisinde ayrıştırıldı: XLSX Agile/Standard desteklenir,
  XLS `FILEPASS` ve CryptoAPI/RC4 desteklenmez.

### Bilinen sınırlar

- CryptoAPI/RC4 ve BIFF `FILEPASS` şifrelemesi desteklenmez.
- Operatör profilleri sentetiktir; resmî operatör şartnamesi değildir.
- Bu sürümde npm registry'ye gerçek yayın yapılmamıştır.

## 1.0.0 — 2026-12-13

### Eklendi

- `@tabulith/adapter-ocr`: Tesseract.js yerel OCR motoru, LSTM WASM çekirdeği ve
  indirilebilir `tur`/`eng` dil paketleri. Dil paketleri SHA-256 ve boyutla doğrulanır.
- PDF adaptöründe metin katmanı yetersiz sayfalar için OCR yedeği; OCR kayıtları
  `inceleme` durumunda, motor/sürüm/dil bilgisi manifest `calisma_ortami` alanında.
- ZIP adaptörüne `createZipAdapter({ innerAdapters })` fabrikası; arşiv içindeki PDF'ler
  OCR ile işlenebilir.
- Uygulamada OCR dil paketi indirme, ilerleme, çevrimdışı Cache Storage ve model boyutu
  gösterimi.
- `docs/api.md`, `examples/sdk-kullanim`, harici SDK tüketici testi ve CycloneDX SBOM.
- Chromium uçtan uca testinde taranmış PDF OCR ve çevrimdışı OCR akışı.

### Değişti

- Tüm yayımlanabilir paketler `1.0.0` sürümüne taşındı; `publishConfig.provenance` etkin.
- `AdapterEvent` birliğine `environment` olayı, `UnitDescriptor` ve kaynak birimine
  `ocr_kullanildi` alanı eklendi.
- Precache listesi OCR dil/WASM varlıklarını dışarıda bırakır; manifest küçük olduğu için
  precache edilir.

### Bilinen sınırlar

- OCR deneyseldir; düşük tarama kalitesi ve karışan karakterler otomatik kesinleştirilmez.
- Şifreli XLSX/XLS desteklenmez.
- Chrome dışındaki gerçek tarayıcı/cihaz matrisi çalıştırılmadı.

## 0.2.0 — 2026-12-13

### Eklendi

- `@tabulith/adapter-xlsx`: XLSX ve XLS (BIFF8) salt okunur adaptör. Çok sayfa, gizli sayfa,
  formül metni/önbellek ayrımı, birleşik hücre ve baştaki sıfır kaybı uyarısı.
- `@tabulith/adapter-pdf`: PDF.js metin katmanı, kelime koordinatları, satır gruplama,
  başlık doğrulama, sayfa muhasebesi ve şifreli PDF parola akışı.
- `@tabulith/adapter-zip`: Güvenli ZIP açma, yol kaçışı reddi, kota/sıkıştırma oranı,
  iç içe arşiv sınırı, ZipCrypto/AES ve üye adaptör devri.
- Parser-core'da ortak `buildTableRecordDraft()` dönüşümü ve `source-info` olayı.
- PDF.js worker'ı ve standart yazı tipleri aynı origin'den precache edilir.
- Chromium uçtan uca testi CSV, XLSX, XLS, PDF, ZIP ve şifreli ZIP kapsamına genişletildi.
- Service worker sonrası çevrimdışı açılış ve çevrimdışı CSV/PDF işleme testi eklendi.
- Sentetik XLSX, XLS, PDF, ZIP ve şifreli ZIP altın fixture'ları.

### Değişti

- `dosya_bicimi` enum'una `zip` eklendi; ZIP kapsayıcı ve üye alanları belgelendi.
- Uygulama arayüzü parola alanı, genişletilmiş destek matrisi ve yeni biçim seçimi kazandı.

### Bilinen sınırlar

- Taranmış PDF/OCR henüz uygulanmadı.
- Şifreli XLSX/XLS desteklenmiyor.
- Chrome dışındaki gerçek tarayıcı/cihaz matrisi çalıştırılmadı.

## 0.1.0 — 2026-12-13

### Eklendi

- pnpm workspace, TypeScript strict yapılandırması ve temel CI iskeleti.
- `@tabulith/record-schema`: Türkçe kayıt/manifest modeli, uyarı ve hata kataloğu,
  tek dönüşüm katmanı ve doğrulayıcılar.
- `@tabulith/parser-core`: adaptör sözleşmesi, olay akışı, iptal, kaynak satırı muhasebesi,
  kararlı kayıt kimliği ve manifest üretimi.
- `@tabulith/adapter-csv`: BOM/UTF-8/Windows-1254 kodlama, ayırıcı tespiti, tırnaklı alan,
  hücre içi satır sonu, başlık eşlemesi ve altbilgi sınıflandırması.
- `@tabulith/profile-telecom-tr`: genel Türk telekom profili ve sürümlü kod sözlüğü.
- `@tabulith/validation`, `@tabulith/export-jsonl`, `@tabulith/export-csv`,
  `@tabulith/worker-protocol`.
- React + Vite PWA kabuğu: dosya seçimi, profil seçimi, ilerleme, iptal, özet, uyarılar,
  JSONL/CSV/manifest indirme ve service worker güncelleme akışı.
- CSV altın testi ve sentetik fixture seti.
- GitHub Pages üzerinde canlı PWA: https://azmisahin-gov.github.io/tabulith/
- Chromium tabanlı uçtan uca duman testi ve CI/Pages iş akışları.

### Bilinen sınırlar

- XLSX, XLS, PDF, ZIP, şifreli dosyalar ve OCR henüz uygulanmadı.
- Gerçek tarayıcı/cihaz matrisi (Chrome, Edge, Firefox, Safari, Android, iOS) çalıştırılmadı.
- npm yayını, `@tabulith` kapsam sahipliği ve Trusted Publisher yapılandırması tamamlanana kadar yapılmadı.
