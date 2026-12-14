# Veri Şeması

Dışa aktarma şeması sürümü: **1.2.0**. Manifest sürümü: **1.1.0**.

## İki katman

1. **SDK iç modeli:** İngilizce tanımlayıcılar (`recordId`, `utcStart`, `recordType`).
2. **Kullanıcıya verilen model:** Türkçe ASCII `snake_case` alan adları (`kayit_id`,
   `baslangic_utc`, `kayit_turu`).

Dönüşüm yalnız `@tabulith/record-schema` içindeki `toExportRecord()` üzerinden yapılır.
Başka paketler alan adlarını kendi başına çevirmez.

## Kayıt örneği

```json
{
  "sema_surumu": "1.2.0",
  "kayit_id": "<64-hex-sha256>",
  "kaynak": {
    "dosya_adi": "sentetik.csv",
    "dosya_sha256": "<64-hex-sha256>",
    "dosya_bicimi": "csv",
    "kapsayici_bicim": null,
    "arsiv_uyesi_adi": null,
    "arsiv_uyesi_bicimi": null,
    "arsiv_uyesi_sha256": null,
    "sayfa_no": null,
    "sayfa_satir_no": null,
    "sayfa_adi": null,
    "sayfa_sirasi": null,
    "satir_no": null,
    "mantiksal_kayit_no": 2,
    "fiziksel_satir_baslangici": 2,
    "fiziksel_satir_bitisi": 2,
    "sinir_kutusu_pt": null
  },
  "siniflandirma": {
    "ham_tip_kodu": "SES",
    "kayit_turu": "sesli",
    "ham_yon_kodu": "MO",
    "yon": "giden",
    "sozluk_kimligi": "telecom-tr-genel",
    "sozluk_surumu": "1.0.0"
  },
  "taraflar": {
    "arayan_ham": "0555 111 22 33",
    "aranan_ham": "0555 444 55 66",
    "arayan_e164": "+905551112233",
    "aranan_e164": "+905554445566"
  },
  "zaman": {
    "baslangic_ham": "01.02.2026 10:00:00",
    "baslangic_yerel": "2026-02-01T10:00:00+03:00",
    "baslangic_utc": "2026-02-01T07:00:00.000Z",
    "saat_dilimi": "Europe/Istanbul",
    "saat_dilimi_kaynagi": "profil"
  },
  "sure": { "ham": "00:01:05", "saniye": 65 },
  "veri_miktari": { "ham": "1,5 MB", "bayt": 1500000, "birim": "mb", "okunamadi": false },
  "ham_veri": { "cikarilan_satir": "...", "hucreler": [] },
  "kalite": { "durum": "inceleme", "uyari_kodlari": ["TIMEZONE_ASSUMED"] }
}
```

## Kaynak biçimleri

`dosya_bicimi` şu değerleri alır: `csv`, `xlsx`, `xls`, `pdf`, `zip`. ZIP bir kapsayıcıdır;
üyenin gerçek biçimi `arsiv_uyesi_bicimi` alanında, üye yolu `arsiv_uyesi_adi` alanında,
açılmış üye özeti `arsiv_uyesi_sha256` alanında tutulur.

- Excel kayıtları `sayfa_adi`, `sayfa_sirasi` ve `satir_no` alanlarını kullanır.
- PDF kayıtları `sayfa_no`, `sayfa_satir_no` ve `sinir_kutusu_pt` alanlarını kullanır.
  OCR ile üretilen PDF kayıtları aynı alanları kullanır; `kalite.durum` her zaman
  `inceleme` olur.
- CSV kayıtları `mantiksal_kayit_no`, `fiziksel_satir_baslangici` ve
  `fiziksel_satir_bitisi` alanlarını kullanır.
- ZIP kayıtları `kapsayici_bicim: "zip"` ve arşiv üyesi alanlarını kullanır.

`ham_veri.hucreler` Excel/CSV hücrelerini sırayla taşır; PDF'de genellikle `null` olur ve
çıkarılan satır `ham_veri.cikarilan_satir` alanında tutulur. Excel hücresinde `formul` ve
`hesaplanmis_deger` ayrı alanlardır; formül hiçbir zaman çalıştırılmaz.

## Veri miktarı

`veri_miktari` yalnız veri oturumlarında veya kaynakta veri miktarı sütunu bulunduğunda
yazılır. Diğer kayıtlarda alan hiç bulunmaz; bu "uygulanamaz" anlamına gelir.

| Alan        | Tür          | Anlam                                                          |
| ----------- | ------------ | -------------------------------------------------------------- |
| `ham`       | string/null  | Kaynaktaki özgün veri miktarı                                  |
| `bayt`      | integer/null | Birimden bağımsız normalize bayt değeri                        |
| `birim`     | string/null  | Tanınan birim (`bayt`, `kb`, `mb`, `gb`, `tb`, `kib`, `mib` …) |
| `okunamadi` | boolean      | Ham değer bayt değerine dönüştürülemediyse `true`              |

- Boş hücre `ham: null`, `bayt: null`, `okunamadi: false` üretir.
- Kaynakta açık `0` değeri `bayt: 0` olur; `null` ile karıştırılmaz.
- Okunamayan değer `0` yapılmaz; `bayt: null`, `okunamadi: true` ve
  `DATA_VOLUME_UNREADABLE` uyarısı üretilir.
- Birim belirtilmemiş sayısal değer bayt kabul edilir. Türkçe yazımda nokta binlik,
  virgül ondalık ayırıcıdır.
- `kb`/`mb`/`gb`/`tb` ondalık (1000), `kib`/`mib`/`gib`/`tib` ikili (1024) çarpan kullanır.

## Kurallar

- `null` ile `0` ayrımı korunur. Bilinmeyen süre `null`, açık sıfır `0`.
- Ham değerler (`arayan_ham`, `baslangic_ham`, `sure.ham`, `veri_miktari.ham`) hiçbir zaman
  normalize değerle ezilmez.
- Uygulanamaz `veri_miktari` alanı yazılmaz; boş, sıfır ve okunamayan değerler ayrı
  gösterilir.
- E.164 yalnız doğrulama başarılıysa üretilir.
- Saat dilimi kesin değilse `baslangic_utc` `null` olur.
- Bilinmeyen tür `bilinmiyor`, bilinmeyen yön `bilinmiyor` olur.
- `kayit_id`, dosya özeti ve kaynak konumundan SHA-256 ile üretilir; ham telefon numarası
  kimlik girdisine yazılmaz.

## Manifest

Manifest Türkçe alan adları kullanır: `bildirim_surumu`, `is_kimligi`, `ozet`,
`kaynak_birimleri`, `atlanan_ogeler`, `hatalar`, `uyari_kodlari`. `atlanan_ogeler` varsayılan
olarak yalnız konum, sınıf ve neden kodu taşır; ham metin taşımaz.

OCR kullanıldığında manifest `calisma_ortami` alanı `ocr_motoru`, `ocr_motor_surumu` ve
`ocr_dilleri` değerlerini taşır. Her kaynak biriminde `ocr_kullanildi` boolean alanı
bulunur. OCR ile üretilen kayıtlarda `kalite.uyari_kodlari` en az `OCR_RECORD_REVIEW`
içerir; düşük güven ayrıca `OCR_LOW_CONFIDENCE` üretir.
