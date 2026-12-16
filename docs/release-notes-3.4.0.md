# Tabulith 3.4.0 — Servis numarası ve kısa kod bilgi düzeyinde

**Sürüm:** 3.4.0
**Tarih:** 16 Aralık 2026

## Özet

Gerçek dökümde kalan 34 “inceleme” kaydının tamamı servis numarası veya kısa kod kaynaklıydı:
28 kayıt `850` servis numarası, 5 kayıt 4 haneli kısa kod, 1 kayıt abone planı dışı uzunluk.
Bunlar veri hatası değil; yalnız abone hattı olmadıkları için E.164 üretilmiyor.

## Değişenler

- `PHONE_SERVICE_NUMBER` eklendi: 444/850 numaraları bilgi olarak işaretlenir, kayıt
  **sorunsuz** kalır.
- `PHONE_SHORT_CODE` bilgi düzeyine alındı: 6 haneden kısa kodlar kaydı incelemeye almaz.
- 444/850 kontrolü uzunluk kuralından önce yapılır (444’lü numaralar 7 hane olabilir).
- `PHONE_INVALID` yalnız gerçek biçim hatalarında (eksik/fazla hane, harf, geçersiz önek)
  üretilir ve kaydı incelemeye alır.

## Beklenen etki

Gerçek dökümde: sorunsuz 1882 → 1915, inceleme 34 → 1 (yalnız abone planı dışı uzunluktaki
kayıt). `PHONE_SERVICE_NUMBER` 28, `PHONE_SHORT_CODE` 5 bilgi satırı olarak görünür.

## Kırıcı değişiklik

Yok. Yeni kod ve yardımcılar isteğe bağlı; eski kodlarla üretilmiş manifestler okunabilir.

## Doğrulama

- Birim/altın testler (kayıt durumu: servis numarası ve kısa kod kabul, 15 hane inceleme).
- Kapsam eşiği, derleme, paket/gizlilik kontrolleri, SDK tüketici ve pilot doğrulamaları.
