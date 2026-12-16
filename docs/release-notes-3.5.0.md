# Tabulith 3.5.0 — Uluslararası numara desteği

**Sürüm:** 3.5.0
**Tarih:** 16 Aralık 2026

## Özet

Gerçek dökümde tek “geçersiz” kalan kayıt `0017749934532` idi: `00` uluslararası öneki + `1`
(ABD/Kanada) + 10 haneli numara. Bu geçerli bir uluslararası numaradır; “geçersiz” sayılması
yanlıştı.

## Değişenler

- `+` veya `00` ile yazılan numaralar **E.164** olarak normalize edilir:
  `0017749934532` → `+17749934532`.
- Bu numaralar `PHONE_INTERNATIONAL` **bilgi** koduyla işaretlenir; kayıt **sorunsuz** kalır.
- E.164 uzunluk sınırı (8–15 hane) dışındaki değerler `PHONE_INVALID` olur ve incelemeye girer.
- `0090 …` gibi uluslararası biçimde yazılmış Türkiye numarası yerel akışa girer; bilgi kodu
  üretilmez.
- Ülke planı doğrulanmaz (ITU E.164 yalnız uzunluk ve önek kuralı uygular); ham değer korunur.

## Beklenen etki

Gerçek dökümde: **1916 sorunsuz / 0 inceleme**. Bilgi satırları: 28 servis numarası,
5 kısa kod, 1 uluslararası numara.

## Kırıcı değişiklik

Yok. `PHONE_REGION_UNKNOWN` yalnız ülke bağlamı olmayan **ulusal** biçimli numaralar için
kullanılmaya devam eder.

## Doğrulama

- `normalizePhone` testleri: `+49`, `0017749934532`, `+1 (774) …`, `0090 …`, kısa ve aşırı uzun.
- Profil altın testi: uluslararası satır kabul, 15 haneli bozuk satır inceleme.
