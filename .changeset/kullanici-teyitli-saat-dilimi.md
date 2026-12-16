---
"@tabulith/parser-core": patch
"@tabulith/record-schema": patch
"@tabulith/profile-vodafone-tr": patch
---

Kullanıcı teyitli saat dilimi artık varsayım sayılmaz: `timezoneSource: "user"` için
`TIMEZONE_ASSUMED` yerine engelleyici olmayan `TIMEZONE_USER_CONFIRMED` bilgi kodu üretilir.
`timezoneSource: "profile"` davranışı değişmedi (`TIMEZONE_ASSUMED`, kayıt `inceleme`).
Vodafone TR XLSX profili 1.1.1: `01`/`31` kayıtları kullanıcı teyitli saat dilimiyle
`sorunsuz` kalır, lejantta olmayan kodlar incelemede kalır.
