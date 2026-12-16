import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";

/**
 * Sentetik Turkcell PDF dökümü üreticisi.
 *
 * Belgenin yapısını taklit eder: ilk sayfada üst metadata ve sütun başlığı,
 * sonraki sayfalarda başlık tekrarı olmadan veri, son sayfada "MMS detay" ve
 * "kayıtlı data bulunamadı" satırı. Görsel sütun sırası: TİP, ARAYAN, ARANAN,
 * YÖNLENDİRME (boş), TARİH/SAAT, SÜRE.
 *
 * Bütün değerler sentetiktir; telefon numaraları `0555` aralığındadır. PDF
 * gövdesi ASCII yazılır (gömülü Helvetica Türkçe karakter kodlayamaz); profil
 * eşlemesi Türkçe başlıkları da normalize ettiği için bu fark davranışı
 * değiştirmez.
 */
export const FIXTURE_COLUMN_X = [20, 70, 180, 300, 400, 520] as const;

export const FIXTURE_HEADER = [
  "TIP",
  "ARAYAN",
  "ARANAN",
  "YONLENDIRME",
  "TARIH/SAAT",
  "SURE",
] as const;

export const FIXTURE_REPORTED_COUNT = 12;

export const FIXTURE_METADATA = [
  "ARAMA DEGERI: MSISDN",
  "ARAMA KRITERI: 05551110001",
  "SORGULANAN TARIH ARALIGI: 17/09/2023 00:00:00 - 17/09/2025 23:59:59",
  "Zaman Dilimi: Europe/Istanbul",
  `TESPIT EDILEN KAYIT SAYISI: ${FIXTURE_REPORTED_COUNT}`,
  "ARAMA TIPI: KONUSMA & SMS & MMS",
  "TESPIT SEKLI: ARAMA",
] as const;

export const FIXTURE_SECTION_LABEL = "KONUSMA & SMS detay";
export const FIXTURE_MMS_LABEL = "MMS detay";
export const FIXTURE_LEGEND_LINE =
  "TIP kolonunda 4,5G Sebekesinden Diger Sebekelere (2G,3G) Gecis ifadesi bulunmaktadir";
export const FIXTURE_SENTINEL_LINE =
  "************************ BU ARAMA SONUCUNDA KAYITLI DATA BULUNAMADI";

/** Sıra: TİP, ARAYAN, ARANAN, YÖNLENDİRME (boş), TARİH/SAAT, SÜRE. */
export type FixtureRow = readonly [string, string, string, string, string, string];

export const FIXTURE_ROWS: readonly FixtureRow[] = [
  ["14", "5551110001", "905552220002", "", "17/09/2023 08:34:49", "37"],
  ["18", "5552220002", "905553330003", "", "17/09/2023 09:10:00", "12"],
  ["10", "5553330003", "905554440004", "", "17/09/2023 10:20:30", "61"],
  ["99", "5554440004", "905555550005", "", "17/09/2023 11:00:00", "5"],
  ["50", "5555550005", "905556660006", "", "17/09/2023 12:00:00", "0"],
  ["40", "5556660006", "905557770007", "", "17/09/2023 13:15:45", "88"],
  ["26", "5557770007", "905558880008", "", "18/09/2023 14:00:00", "0"],
  ["80", "5558880008", "905559990009", "", "18/09/2023 15:30:00", "0"],
  // 850 servis numarası: abone hattı değil, E.164 üretilmez ama kayıt sorunsuz.
  ["14", "5559990009", "908502022020", "", "19/09/2023 09:00:00", "120"],
  // 4 haneli kısa kod: SMS alıcısı, E.164 üretilmez ama kayıt sorunsuz.
  ["90", "5559990009", "5721", "", "19/09/2023 09:05:00", "0"],
  // 15 hane: abone planı dışı, gerçek veri hatası -> inceleme.
  ["14", "5559990009", "905551112223344", "", "19/09/2023 09:10:00", "5"],
  // `00` + ülke kodu: uluslararası numara, E.164 üretilir, kayıt sorunsuz.
  ["90", "5559990009", "0017749934532", "", "19/09/2023 09:15:00", "0"],
];

export interface FixtureOptions {
  /**
   * Sayfa 3'te başlığın hemen altına numara içeren metadata satırı ekler.
   * Bu satır bilgi satırı sayılmaz (uzun sayı içerir); profil altbilgi deseniyle
   * elenmezse sahte kayda dönüşür.
   */
  metadataAfterHeader?: boolean;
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
  let y = 770;
  for (const line of FIXTURE_METADATA) {
    firstPage.drawText(line, { x: 20, y, size: 8, font });
    y -= 14;
  }
  y -= 8;
  firstPage.drawText(FIXTURE_SECTION_LABEL, { x: 20, y, size: 9, font });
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
  if (options.metadataAfterHeader) {
    thirdPage.drawText(FIXTURE_METADATA[1] ?? "", { x: 20, y, size: 8, font });
    y -= 20;
  }
  for (const row of FIXTURE_ROWS.slice(6)) {
    drawRow(thirdPage, font, y, row);
    y -= 20;
  }

  // Son sayfa: MMS bölümü, lejant ve "kayıt bulunamadı" satırı.
  const lastPage = document.addPage([600, 800]);
  lastPage.drawText(FIXTURE_MMS_LABEL, { x: 20, y: 760, size: 9, font });
  lastPage.drawText(FIXTURE_LEGEND_LINE, { x: 20, y: 740, size: 8, font });
  lastPage.drawText(FIXTURE_SENTINEL_LINE, { x: 20, y: 720, size: 8, font });

  return document.save();
}
