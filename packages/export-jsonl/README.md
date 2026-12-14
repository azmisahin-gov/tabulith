# @tabulith/export-jsonl

Türkçe ASCII alan adlarıyla UTF-8 JSONL üretir. Çıktı BOM içermez ve JSON dizisine sarılmaz.

İsteğe bağlı maskeleme:

```ts
const jsonl = toJsonl(records, {
  maskParties: true,
  includeRawData: false,
  maskedFieldFlag: true,
});
```

`maskParties` taraf ham/E.164 alanlarını `***` yapar. `includeRawData` verilmezse
`maskParties` açıkken `ham_veri` alanı çıkarılır; ham veriyi açıkça isteyen kullanıcı
`includeRawData: true` vermelidir. Maskeleme açıkken `numara_maskelendi` ve
`ham_veri_dahil_edildi` alanları yazılır.
