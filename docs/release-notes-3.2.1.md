# Tabulith 3.2.1 — Demo, doğrulanmış Turkcell profilini sunuyor

**Sürüm:** 3.2.1
**Tarih:** 15 Aralık 2026

## Özet

Geliştirici demosunda (`apps/web`) yalnız private test profili seçilebiliyordu. Artık
yayımlanan tek ürün profili olan **Turkcell PDF** (`turkcell-tr-pdf` 1.1.0) da listede.

## Değişenler

- `apps/web/src/app/profiles.ts`: demo profil kayıt defteri (`test-genel` + `turkcell-tr-pdf`).
- Demo, örnek dosyalarıyla uyumlu `test-genel` profiliyle açılır; Turkcell PDF profili
  listeden seçilir.
- Profil bölümü metni güncellendi: hangi profilin doğrulanmış ürün profili, hangisinin
  yayımlanmayan test fixture'ı olduğu açıkça yazıyor.
- Parser worker profili ortak kayıt defterinden çözer.

## Kırıcı değişiklik

Yok. Paket sürümleri değişmedi; yalnız private web uygulaması güncellendi.

## Doğrulama

- Biçim, lint, typecheck, birim/altın testleri, üretim derlemesi.
- Chromium uçtan uca duman testi (CSV, XLSX, XLS, PDF, şifreli PDF/XLSX/ZIP, OCR, ZIP).
