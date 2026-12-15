import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";

/**
 * Sentetik Turkcell PDF dökümü üreticisi.
 *
 * Yapı raporundaki düzeni taklit eder: altı sütun, `dd/MM/yyyy HH:mm:ss` tarih
 * biçimi, sütun başlığının yalnız ilk sayfada bulunması ve son sayfada "kayıtlı
 * veri bulunamadı" satırı. Bütün değerler sentetiktir; telefon numaraları `0555`
 * aralığındadır. PDF gövdesi ASCII yazılır (gömülü Helvetica Türkçe karakter
 * kodlayamaz); profil eşlemesi Türkçe başlıkları da normalize ettiği için bu
 * fark eşleme davranışını değiştirmez.
 */
export const FIXTURE_COLUMN_X = [20, 121, 230, 329, 433, 536] as const;

export const FIXTURE_HEADER = [
  "TARIH SAAT",
  "ARAYAN",
  "ARANAN",
  "TUR",
  "YONLENDIRME",
  "SURE",
] as const;

export const FIXTURE_LEGEND_LINE = "Zaman Dilimi: 01/12/2025 00:00:00 - 31/12/2025 23:59:59";

export const FIXTURE_SENTINEL_LINE =
  "************************ BU ARAMA SONUCUNDA KAYITLI DATA BULUNAMADI";

export type FixtureRow = readonly [string, string, string, string, string, string];

export const FIXTURE_ROWS: readonly FixtureRow[] = [
  ["05/01/2026 09:15:00", "05551110001", "05552220002", "ARAMA", "", "65"],
  ["05/01/2026 10:42:31", "05552220002", "05553330003", "SMS", "", "0"],
  ["05/01/2026 11:05:12", "05553330003", "05554440004", "14", "", "132"],
  ["06/01/2026 08:00:05", "05554440004", "05555550005", "14", "", "47"],
  ["06/01/2026 12:30:00", "05555550005", "05551110001", "99", "", "8"],
  ["06/01/2026 13:00:00", "05551110001", "05556660006", "ARAMA", "YONLENDIRILEN", "0"],
  ["07/01/2026 14:20:59", "05556660006", "05557770007", "MMS", "", "0"],
  ["07/01/2026 15:00:00", "05557770007", "05558880008", "DATA", "", "1024"],
];

export interface FixtureOptions {
  /** Sayfa 3'te başlığın hemen altına bilgi/lejant satırı ekler. */
  legendAfterHeader?: boolean;
}

function drawRow(page: PDFPage, font: PDFFont, y: number, row: readonly string[]): void {
  row.forEach((value, index) => {
    if (value === "") return;
    page.drawText(value, { x: FIXTURE_COLUMN_X[index] ?? 20, y, size: 9, font });
  });
}

export async function buildTurkcellFixturePdf(options: FixtureOptions = {}): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);

  const firstPage = document.addPage([600, 800]);
  let y = 760;
  firstPage.drawText("ARAMA DEGERLENDIRME RAPORU", { x: 20, y, size: 11, font });
  y -= 20;
  firstPage.drawText(FIXTURE_LEGEND_LINE, { x: 20, y, size: 8, font });
  y -= 16;
  firstPage.drawText("(Gun/Ay/Yil Saat:Dakika:Saniye)", { x: 20, y, size: 8, font });
  y -= 20;
  drawRow(firstPage, font, y, FIXTURE_HEADER);
  y -= 20;
  for (const row of FIXTURE_ROWS.slice(0, 3)) {
    drawRow(firstPage, font, y, row);
    y -= 20;
  }

  // İkinci sayfa: başlık tekrarı yok; başlık ilk sayfadan taşınır.
  const secondPage = document.addPage([600, 800]);
  y = 760;
  for (const row of FIXTURE_ROWS.slice(3, 6)) {
    drawRow(secondPage, font, y, row);
    y -= 20;
  }

  // Üçüncü sayfa: başlık belge ortasında tekrar eder.
  const thirdPage = document.addPage([600, 800]);
  y = 760;
  drawRow(thirdPage, font, y, FIXTURE_HEADER);
  y -= 20;
  if (options.legendAfterHeader) {
    thirdPage.drawText(FIXTURE_LEGEND_LINE, { x: 20, y, size: 8, font });
    y -= 20;
  }
  for (const row of FIXTURE_ROWS.slice(6)) {
    drawRow(thirdPage, font, y, row);
    y -= 20;
  }

  // Son sayfa: yalnız "kayıt bulunamadı" satırı.
  const lastPage = document.addPage([600, 800]);
  lastPage.drawText(FIXTURE_SENTINEL_LINE, { x: 20, y: 760, size: 8, font });

  return document.save();
}
