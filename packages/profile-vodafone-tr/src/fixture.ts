import { utils, write, type WorkBook, type WorkSheet } from "@e965/xlsx";

/**
 * Sentetik Vodafone XLSX dökümü üreticisi.
 *
 * Belgenin yapı raporundaki düzeni taklit eder: 1-2. satırlar metadata (birleşik
 * hücreler), 3. satır sütun başlığı, veri 4. satırdan başlar, sayfa sonunda lejant ve
 * toplam satırları bulunur. Görsel sütun sırası: Sıra, Tip, Arayan, Aranan,
 * Tarih-zaman, Süre. Bütün hücreler metin biçimindedir.
 *
 * Bütün değerler sentetiktir; telefon numaraları `0555` aralığındadır. Gerçek numara,
 * isim, IMEI/IMSI, konum veya mesaj içeriği yoktur. Rapordaki maskeli değerler
 * (X içeren alanlar) kullanılmaz.
 */
export const FIXTURE_SHEET_NAME = "Sayfa 1";

export const FIXTURE_HEADER = ["Sıra", "Tip", "Arayan", "Aranan", "Tarih-zaman", "Süre"] as const;

/** Sentetik şifreli fixture'ın parolası. Gerçek belge parolası değildir. */
export const FIXTURE_PASSWORD = "sentetik-vodafone-parola";

export const FIXTURE_METADATA_ROWS: readonly (readonly string[])[] = [
  ["VODAFONE ARAMA DÖKÜMÜ (SENTETİK)", "1", "", "", "", ""],
  ["Sorgu Kriteri:", "05550000000", "01/01/2026 - 31/01/2026", "", "", ""],
];

/** Sayfa sonundaki lejant ve toplam satırları; veri sayılmamalıdır. */
export const FIXTURE_LEGEND_ROWS: readonly (readonly string[])[] = [
  ["Lejant: Tip kodu açıklamaları bu satırda yer alır (sentetik)", "", "", "", "", ""],
  ["Toplam: 8 kayıt", "", "", "", "", ""],
];

/** Sıra: Sıra, Tip, Arayan, Aranan, Tarih-zaman, Süre. */
export type FixtureRow = readonly [string, string, string, string, string, string];

export const FIXTURE_ROWS: readonly FixtureRow[] = [
  ["1", "01", "05551110001", "05552220002", "05/01/2026 09:00:00", "37"],
  ["2", "01", "05551110001", "05552220002", "05/01/2026 09:10:00", "12"],
  // Raporda görülmeyen kod: sözlükte yok, tür ve yön bilinmiyor kalmalı.
  ["3", "77", "05553330003", "05554440004", "05/01/2026 10:00:00", "0"],
  // Boş Aranan hücresi: kaydırma yapmadan boş kalmalı.
  ["4", "01", "05555550005", "", "05/01/2026 10:30:00", "61"],
  // Boş Tip ve boş Süre hücreleri.
  ["5", "", "05556660006", "05557770007", "05/01/2026 11:00:00", ""],
  // Boş Arayan hücresi.
  ["6", "01", "", "05558880008", "06/01/2026 12:00:00", "5"],
  // 850 servis numarası: abone hattı değil, E.164 üretilmez; bilgi kodudur.
  ["7", "01", "05559990009", "908502022020", "06/01/2026 13:00:00", "120"],
  ["8", "01", "05551110001", "05552220002", "06/01/2026 14:00:00", "88"],
];

export const FIXTURE_RECORD_COUNT = FIXTURE_ROWS.length;

function fixtureSheet(): WorkSheet {
  const rows: string[][] = [
    ...FIXTURE_METADATA_ROWS.map((row) => [...row]),
    [...FIXTURE_HEADER],
    ...FIXTURE_ROWS.map((row) => [...row]),
    ...FIXTURE_LEGEND_ROWS.map((row) => [...row]),
  ];
  const sheet = utils.aoa_to_sheet(rows);
  // Rapordaki metadata satırlarında birleşik hücreler vardır.
  sheet["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } },
    { s: { r: 1, c: 2 }, e: { r: 1, c: 5 } },
  ];
  return sheet;
}

export function buildVodafoneFixtureWorkbook(): WorkBook {
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, fixtureSheet(), FIXTURE_SHEET_NAME);
  return workbook;
}

/** Şifresiz sentetik XLSX çıktısı. */
export function buildVodafoneFixtureXlsx(): Uint8Array {
  const output = write(buildVodafoneFixtureWorkbook(), { type: "array", bookType: "xlsx" });
  return new Uint8Array(output as ArrayBuffer);
}
