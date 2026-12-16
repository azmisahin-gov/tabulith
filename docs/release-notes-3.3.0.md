# Tabulith 3.3.0 — Yön kodları ve teşhis dağılımı

**Sürüm:** 3.3.0
**Tarih:** 16 Aralık 2026

## Özet

Gerçek Turkcell dökümüyle yapılan incelemede yönü bilinmeyen 189 kaydın tamamının yalnız iki
TİP kodundan geldiği görüldü: `10` (Telefon, 139 kayıt) ve `90` (SMS, 50 kayıt). Bu döküm
türünde `ARAYAN` her satırda sorgulanan MSISDN'dir; belge sahibi tüm kayıtların giden olduğunu
teyit etti. Bu nedenle iki kod **giden** olarak eşlendi.

## Profil değişiklikleri

- `@tabulith/profile-turkcell-tr` 1.2.0
  - `10` → voice + giden
  - `90` → sms + giden
  - `30` ve `80` yönsüz bırakıldı (görülürse inceleme).
  - `notes` ve `turkcellTrPdfVerification.note` yön kararının kaynağını yazıyor.

## Beklenen etki

Sentetik altın testte kabul edilen kayıt 4 → 5, inceleme 4 → 3 oldu. Gerçek dökümde
`DIRECTION_CODE_UNKNOWN` uyarısının 189 → 0 olması beklenir (aynı belge için).

## Kırıcı değişiklik

Yok. Davranış yalnız bu profil sürümünde değişti; diğer paketler ve şema aynı.

## Doğrulama

- Profil altın testleri (12), adaptör testleri, kapsam eşiği, derleme, paket ve gizlilik
  kontrolleri, SDK tüketici/pilot doğrulamaları, Chromium duman testi.
