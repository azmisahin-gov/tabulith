# Tabulith 3.5.1 — Motor sürümü bildirimi düzeltmesi

**Sürüm:** 3.5.1
**Tarih:** 16 Aralık 2026

## Düzeltme

`@tabulith/parser-core` içindeki `PARSER_VERSION` sabiti **1.2.0**'da kalmıştı. Paket sürümü
1.6.0 olsa da manifest ve teknik rapor “Tabulith parser 1.2.0” yazıyordu. Bu, raporun yöntem
bölümünü yanlış gösteriyordu.

- `PARSER_VERSION` paket sürümüne eşitlendi (1.6.1).
- `PARSER_VERSION === package.json.version` olduğunu doğrulayan test eklendi; bir daha
  sessizce sapamaz.

## Kırıcı değişiklik

Yok. Yalnız manifest alanının değeri düzelir.

## Doğrulama

- Birim testleri (parser-core 70), kapsam eşiği, derleme, paket/gizlilik kontrolleri, SDK
  tüketici ve pilot doğrulamaları.
