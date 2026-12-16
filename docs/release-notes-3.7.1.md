# Tabulith SDK 3.7.1 sürüm notları

Bu sürüm, kullanıcı teyitli saat dilimini “varsayım” sayan motor davranışını düzeltir.
Ayrıştırma kuralları, kayıt şeması alanları ve dışa aktarma biçimi değişmez.

## Düzeltildi: kullanıcı teyidi ile profil varsayımı ayrıldı

Önceki sürümde `timezoneSource` değeri `"source"` dışında ne olursa olsun `TIMEZONE_ASSUMED`
üretiliyordu. Bu, kaynakta saat dilimi satırı olmayan ama kullanıcının açıkça teyit ettiği
belgelerde doğru sınıflandırılan kayıtları da `inceleme` durumuna alıyordu.

| `timezoneSource`               | Uyarı kodu                        | Kayıt durumu |
| ------------------------------ | --------------------------------- | ------------ |
| `"source"`                     | —                                 | `sorunsuz`   |
| `"user"` (kullanıcı teyidi)    | `TIMEZONE_USER_CONFIRMED` (bilgi) | `sorunsuz`   |
| `"profile"` (profil varsayımı) | `TIMEZONE_ASSUMED`                | `inceleme`   |
| `"unknown"`                    | `TIMEZONE_UNKNOWN`                | `inceleme`   |

`TIMEZONE_USER_CONFIRMED` `NON_BLOCKING_WARNING_CODES` listesindedir; uyarı olarak değil
**bilgi** olarak raporlanır. Varsayım gizlenmez: kaynakta saat dilimi olmadığı kodun kendisinde
ve açıklamasında görünür.

## Paketler

- `@tabulith/parser-core` **1.6.2**: `parseDateTimeFields` saat dilimi kaynağına göre uyarı seçer.
- `@tabulith/record-schema` **1.3.1**: `TIMEZONE_USER_CONFIRMED` kataloğa ve
  `NON_BLOCKING_WARNING_CODES` listesine eklendi; `TIMEZONE_ASSUMED` açıklaması daraltıldı.
- `@tabulith/profile-vodafone-tr` **1.1.1**: profil notu yeni bilgi kodunu bildirir.

## Davranış etkisi

Vodafone TR XLSX profili (`timezoneSource: "user"`, `Europe/Istanbul`) ile:

- `01` (ses/giden) ve `31` (SMS/giden) kayıtları **`sorunsuz`** olur; `TIMEZONE_ASSUMED` yoktur.
- Lejantta olmayan kodlar (`99` gibi) `TYPE_CODE_UNKNOWN` / `DIRECTION_CODE_UNKNOWN` ile
  `inceleme` durumunda kalır.
- Süre, tarih ve numara alanları değişmez.

Turkcell PDF profili (`timezoneSource: "source"`) etkilenmez.

## Testler

- `user` → `TIMEZONE_USER_CONFIRMED`, `TIMEZONE_ASSUMED` yok, engelleyici kod yok.
- `profile` → `TIMEZONE_ASSUMED`, kayıt `inceleme`.
- `source` → hiç uyarı yok.
- Override ile `timezoneSource: "user"` yolu.
- Vodafone altın testleri: `01`/`31` → `sorunsuz`, `99` → `inceleme`.
