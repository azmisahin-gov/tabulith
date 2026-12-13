# Katkı Rehberi

## Dil

Kullanıcıya, proje sahibine ve ekip arkadaşlarına yönelik bütün açıklamalar Türkçedir.
Kod tanımlayıcıları, paket adları ve dosya adları İngilizce kalabilir.

## Dal ve commit

- Dal adları küçük harfli Türkçe ASCII olur: `ozellik/csv-satir-muhasebesi`,
  `duzeltme/ayirici-secimi`, `belge/kurulum-kilavuzu`.
- Commit önekleri: `ozellik:`, `duzeltme:`, `guvenlik:`, `belge:`, `test:`, `bakim:`.
- `main` üzerine doğrudan push yapılmaz.

## Değişiklik akışı

1. İlgili issue veya iş tanımını okuyun.
2. Risk sınıfını belirleyin (düşük, orta, yüksek, kritik).
3. En küçük güvenli değişikliği yapın.
4. Test ekleyin veya güncelleyin.
5. `pnpm verify` ve gerekli ek kontrolleri çalıştırın.
6. Türkçe Pull Request açın.

## Pull Request kontrol listesi

- [ ] Özet ve kullanıcı etkisi yazıldı.
- [ ] Etkilenen paketler belirtildi.
- [ ] Test sonuçları ve çalıştırılamayan testler yazıldı.
- [ ] Veri şeması/API etkisi belirtildi.
- [ ] Gizlilik ve güvenlik etkisi belirtildi.
- [ ] Destek matrisi ve dokümanlar güncellendi.
- [ ] Test edilmemiş özellik destekleniyor gibi gösterilmedi.

## Test komutları

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm verify:boundaries
pnpm verify:fixtures
```
