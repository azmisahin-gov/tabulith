# @tabulith/export-csv

Türkçe sütun başlıklarıyla CSV üretir. İç içe alanlar noktalı yol ile düzleştirilir.
`veri_miktari.*` sütunları Türkçe adlarla yer alır.

Formül enjeksiyonuna yol açabilecek `=`, `+`, `-`, `@` başlangıçlı metin hücreleri kesme işaretiyle korunur. Ham değer JSONL çıktısında değiştirilmeden kalır.

İsteğe bağlı maskeleme:

```ts
const csv = toCsv(records, {
  maskParties: true,
  includeRawData: false,
  maskedFieldFlag: true,
});
```

`maskParties` taraf ham/E.164 alanlarını `***` yapar. `includeRawData` verilmezse
`maskParties` açıkken ham veri sütunları da boşaltılır; ham veriyi açıkça isteyen kullanıcı
`includeRawData: true` vermelidir. Maskeleme açıkken `numara_maskelendi` ve
`ham_veri_dahil_edildi` sütunları eklenir.
