# Tabulith 3.1.0 — Turkcell PDF profili (yapı doğrulandı)

**Sürüm:** 3.1.0
**Tarih:** 15 Aralık 2026

## Özet

Yayımlanabilir tek operatör profili eklendi: `@tabulith/profile-turkcell-tr`. Profil,
metin katmanlı ve şifresiz bir Turkcell PDF dökümünün **yapı raporundan** üretildi. Yapı
raporu ham değer içermez; telefon numarası, isim, IMEI/IMSI, konum ve mesaj içeriği
pakete alınmadı.

Profilin doğrulama düzeyi `structure` olarak işaretlidir. Belge yapısı doğrulandı; sütun
başlıkları ve sayısal kod sözlüğü yapı raporunda bulunmadığı için geçicidir.

## Eklendi

- `@tabulith/profile-turkcell-tr` 1.0.0
  - `turkcellTrPdfProfile`, `turkcellTrPdfDictionary`, `turkcellTrPdfVerification`,
    `findTurkcellTrPdfProfile`.
  - Tarih/saat biçimi `dd/MM/yyyy HH:mm:ss`; sayfa düzeni, başlık tekrarı davranışı,
    bilgi/lejant ve "kayıt bulunamadı" satırı desenleri yapı raporundan doğrulandı.
- Sentetik PDF fixture üreticisi ve altın testler:
  - eksik hücre (boş yön sütunu) kaydırmadan korunur,
  - tekrarlanan başlık satırı kayıt sayılmaz, başlık sayfalar arasında taşınır,
  - bilinmeyen sayısal kod `bilinmiyor` olur ve incelemeye ayrılır,
  - tarih aralığı içeren bilgi satırı sahte kayda dönüşmez,
  - kaynak satırı muhasebesi tutar.

## Değişti

- `pnpm release:sdk`, `npm pack` içerik kontrolü ve yayın hazırlığı kontrolü yeni paketi
  kapsar.
- README, SDK API, operatör profili belgesi ve değişiklik günlüğü güncellendi.
- Sürüm 3.1.0; `@tabulith/web` 3.1.0.

## Geçici alanlar

| Alan             | Neden geçici                                                         |
| ---------------- | -------------------------------------------------------------------- |
| `columns`        | Yapı raporu sütun başlığı metni değil, yalnız x konumu içerir        |
| `dictionary`     | Rapor sayısal kodları süre ve diğer sayılardan ayırmaz               |
| `durationFormat` | Sayısal hücrelerden `seconds` çıkarımı yapıldı                       |
| `timezone`       | `Zaman Dilimi:` değeri raporda maskeli; `Europe/Istanbul` varsayıldı |

Bu nedenle Turkcell PDF işlerinde tür ve yön `bilinmiyor`, saat dilimi kaynağı `profil`
olur ve bütün kayıtlar `inceleme` durumuna ayrılır. Yanlış sınıflandırma üretmemek için
bilinçli tercih edilmiştir.

## Kırıcı değişiklik

Yok. Paket eklemesi geriye uyumludur; mevcut paket sürümleri değişmedi.

## Doğrulama

- Biçim, lint, typecheck, birim/altın testleri ve kapsam eşiği.
- Üretim derlemesi.
- Paket sınırı, fixture gizlilik ve `npm pack` içerik kontrolleri.
- Harici SDK tüketici testi ve SDK pilotu.
- Chromium uçtan uca duman testi.

## Bilinen sınırlar

- Sütun başlıkları gerçek belgeyle doğrulanana kadar yanlış eşleme olasılığı vardır.
- Sayısal tür/yön kodları eşlenmez; kod lejantı sağlanana kadar kayıtlar incelemede kalır.
- Profil yalnız metin katmanlı PDF içindir; taranmış PDF/OCR bu profille doğrulanmadı.
