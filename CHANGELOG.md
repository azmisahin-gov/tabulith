# Değişiklik Günlüğü

Bütün önemli değişiklikler bu dosyada tutulur. Sürüm numaraları SemVer 2.0.0 izler.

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
