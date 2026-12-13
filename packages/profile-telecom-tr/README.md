# @tabulith/profile-telecom-tr

Türk telekom dökümü profilleri ve sürümlü kod sözlüğü.

- `telecom-tr-genel`: doğrulanmış genel profil (sentetik CSV altın testi).
- `turkcell-tr`, `turk-telekom-tr`, `vodafone-tr`, `telsim-tr`, `bimcell-tr`, `pttcell-tr`:
  deneysel profiller. Gerçek operatör dosyasıyla doğrulanmadıkları için kayıtları
  `PROFILE_UNVERIFIED` uyarısıyla incelemeye ayırır.

MO/MT yön eşlemesi yalnız bu profilin açık sözleşmesidir; başka bir kaynak için doğrulanmadan
kullanılmamalıdır.
