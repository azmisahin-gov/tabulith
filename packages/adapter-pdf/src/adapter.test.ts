import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument, StandardFonts, type PDFPage } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  bytesInputSource,
  createParser,
  type OperatorProfile,
  type ParserEvent,
} from "@tabulith/parser-core";
import { testProfile } from "@tabulith/test-profile";
import { toExportRecord, type ExportRecord, type Manifest } from "@tabulith/record-schema";
import { createTesseractOcrEngine, type OcrEngine } from "@tabulith/adapter-ocr";
import { createPdfAdapter } from "./adapter.js";

const COLUMN_X = [40, 150, 260, 360, 420, 490];
const HEADER = ["Tarih Saat", "Arayan", "Aranan", "Tur", "Yon", "Sure"];
const STANDARD_FONT_DATA_URL = fileURLToPath(
  new URL("../node_modules/pdfjs-dist/standard_fonts/", import.meta.url),
);
const testPdfAdapter = createPdfAdapter({ standardFontDataUrl: STANDARD_FONT_DATA_URL });

/** Yalnız bu testte kullanılan sentetik PDF tablo düzeni; ürün profili değildir. */
const TEST_PDF_PROFILE: OperatorProfile = {
  id: "test-pdf-tablo",
  version: "1.0.0",
  organizationLabel: "Test PDF tablosu",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  timezoneSource: "profile",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd/MM/yyyy HH:mm:ss",
  durationFormat: "seconds",
  delimiter: null,
  encodings: ["utf-8", "windows-1254"],
  headerRow: null,
  columns: [
    {
      field: "startDateTime",
      aliases: ["tarih/saat", "tarih saat", "tarih-zaman", "tarih zaman"],
    },
    { field: "caller", aliases: ["arayan", "arayan numara", "arayan no"] },
    { field: "callee", aliases: ["aranan", "aranan numara", "aranan no"] },
    { field: "rawTypeCode", aliases: ["tip", "tür", "tur"] },
    {
      field: "rawDirectionCode",
      aliases: ["yönlendirme", "yonlendirme", "tip", "tür", "tur"],
    },
    { field: "duration", aliases: ["süre", "sure"] },
    { field: "dataVolume", aliases: ["veri miktarı", "veri miktari"] },
  ],
  footerPatterns: ["toplam", "total", "lejant", "kolonunda", "göstermektedir", "belirtmektedir"],
  dictionary: {
    id: "test-pdf-tablo",
    version: "1.0.0",
    entries: [
      { rawCode: "14", recordType: "voice", direction: "outgoing", description: "Sesli arama" },
      { rawCode: "16", recordType: "voice", direction: "outgoing", description: "Sesli arama" },
      { rawCode: "18", recordType: "voice", direction: "incoming", description: "Gelen arama" },
      { rawCode: "90", recordType: "sms", description: "SMS" },
    ],
  },
  notes: "Yalnız test amaçlı sentetik düzen; ürün profili değildir.",
  validFrom: null,
  validTo: null,
  testedFormats: ["pdf"],
  worksheetLayout: "Test PDF metin tablosu.",
  reportedCountScope: "Test fixture'ında bildirilen toplam karşılaştırılmaz.",
  goldenTestIds: [],
};

function drawRow(
  page: PDFPage,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  y: number,
  row: readonly string[],
): void {
  row.forEach((value, index) => {
    page.drawText(value, { x: COLUMN_X[index] ?? 40, y, size: 9, font });
  });
}

async function makePdf(options: {
  pages: readonly (readonly (readonly string[])[])[];
  emptyPage?: boolean;
  noHeader?: boolean;
  footer?: boolean;
}): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);

  for (const rows of options.pages) {
    const page = document.addPage([600, 800]);
    let y = 740;
    if (!options.noHeader) {
      drawRow(page, font, y, HEADER);
      y -= 20;
    }
    for (const row of rows) {
      drawRow(page, font, y, row);
      y -= 20;
    }
    if (options.footer !== false) {
      page.drawText("Sayfa 1 / 1", { x: 40, y: 40, size: 8, font });
    }
  }

  if (options.emptyPage) {
    document.addPage([600, 800]);
  }

  return document.save();
}

function row(
  dateTime: string,
  caller: string,
  callee: string,
  type: string,
  direction: string,
  duration: string,
): readonly string[] {
  return [dateTime, caller, callee, type, direction, duration];
}

interface RunResult {
  records: ExportRecord[];
  manifest: Manifest;
  events: ParserEvent[];
}

async function runPdf(
  bytes: Uint8Array,
  fileName = "kayitlar.pdf",
  password?: string,
): Promise<RunResult> {
  const parser = createParser({ adapters: [testPdfAdapter] });
  const run = await parser.createRun({
    input: bytesInputSource(fileName, bytes),
    profile: testProfile,
    now: () => new Date("2026-02-01T00:00:00.000Z"),
    jobId: "00000000-0000-4000-8000-000000000000",
    ...(password !== undefined ? { password } : {}),
  });
  const records: ExportRecord[] = [];
  const events: ParserEvent[] = [];
  let manifest: Manifest | null = null;
  for await (const event of run.events()) {
    events.push(event);
    if (event.type === "record") records.push(toExportRecord(event.record));
    if (event.type === "complete") manifest = event.manifest;
  }
  if (!manifest) throw new Error("complete olayı gelmedi");
  return { records, manifest, events };
}

describe("PDF metin adaptörü", () => {
  it("sayfa bazında kayıt, konum ve muhasebe üretir", async () => {
    const bytes = await makePdf({
      pages: [
        [
          row("01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10"),
          row("01.02.2026 10:05:00", "05554445566", "05551112233", "SMS", "MT", "00:00:00"),
        ],
        [row("01.02.2026 10:10:00", "05551112233", "05554445566", "SES", "MO", "00:01:00")],
      ],
    });
    const { records, manifest } = await runPdf(bytes);

    expect(records).toHaveLength(3);
    const first = records[0];
    expect(first?.kaynak.dosya_bicimi).toBe("pdf");
    expect(first?.kaynak.sayfa_no).toBe(1);
    expect(first?.kaynak.sayfa_satir_no).toBe(2);
    expect(first?.kaynak.sinir_kutusu_pt).not.toBeNull();
    expect(first?.siniflandirma.kayit_turu).toBe("sesli");
    expect(first?.siniflandirma.yon).toBe("giden");
    expect(first?.sure.saniye).toBe(10);
    expect(records[2]?.kaynak.sayfa_no).toBe(2);
    expect(manifest.kaynak_birimleri).toHaveLength(2);
    expect(manifest.kaynak_birimleri[0]?.birim_turu).toBe("pdf_sayfasi");
    expect(manifest.ozet.sayim_mutabakati).not.toBe("farkli");
  });

  it("altbilgiyi ve sayfa numarasını kayıt saymaz", async () => {
    const bytes = await makePdf({
      pages: [[row("01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10")]],
    });
    const { manifest } = await runPdf(bytes);
    expect(manifest.kaynak_birimleri[0]?.altbilgi_ve_aciklama_satiri_sayisi).toBe(1);
    expect(manifest.ozet.sayim_mutabakati).not.toBe("farkli");
  });

  it("çok sözcüklü hücreyi tek sütunda birleştirir", async () => {
    const bytes = await makePdf({
      pages: [
        [row("01.02.2026 10:00:00", "05551112233", "05554445566", "KISA MESAJ", "MO", "00:00:10")],
      ],
    });
    const { records } = await runPdf(bytes);
    expect(records[0]?.siniflandirma.kayit_turu).toBe("sms");
    expect(records[0]?.siniflandirma.ham_tip_kodu).toBe("KISA MESAJ");
  });

  it("metin katmanı olmayan sayfayı açıkça bildirir", async () => {
    const bytes = await makePdf({ pages: [], emptyPage: true });
    const { events, manifest } = await runPdf(bytes);
    expect(
      events.some((event) => event.type === "warning" && event.code === "PDF_NO_TEXT_LAYER"),
    ).toBe(true);
    expect(manifest.ozet.inceleme_gerektiren_kayit_sayisi).toBe(0);
  });

  it("başlık bulunamazsa satırları sessizce kaybetmez", async () => {
    const bytes = await makePdf({
      pages: [[["yalniz", "serbest", "metin"]]],
      noHeader: true,
      footer: false,
    });
    const { events, manifest } = await runPdf(bytes);
    expect(events.some((event) => event.type === "warning" && event.code === "NOT_A_TABLE")).toBe(
      true,
    );
    expect(manifest.kaynak_birimleri[0]?.atlanan_satir_sayisi).toBe(1);
    expect(manifest.ozet.sayim_mutabakati).not.toBe("farkli");
  });

  it("doğru parola ile şifreli PDF'i açar", async () => {
    const bytes = new Uint8Array(
      readFileSync(new URL("../../../fixtures/golden/pdf/sifreli.pdf", import.meta.url)),
    );
    const { records, manifest } = await runPdf(bytes, "sifreli.pdf", "gizli-parola");
    expect(records).toHaveLength(2);
    expect(manifest.kaynak_dosya.sifreli).toBe(true);
    expect(manifest.kaynak_dosya.sifreleme_yontemi).toContain("PDF");
  });

  it("şifresiz PDF'e verilen parolayı şifreli olarak işaretlemez", async () => {
    const bytes = new Uint8Array(
      readFileSync(new URL("../../../fixtures/golden/pdf/temel.pdf", import.meta.url)),
    );
    const { records, manifest } = await runPdf(bytes, "temel.pdf", "gereksiz-parola");
    expect(records).toHaveLength(2);
    expect(manifest.kaynak_dosya.sifreli).toBe(false);
    expect(manifest.kaynak_dosya.sifreleme_yontemi).toBeNull();
  });

  it("yanlış parolayı parola kırma denemeden reddeder", async () => {
    const bytes = new Uint8Array(
      readFileSync(new URL("../../../fixtures/golden/pdf/sifreli.pdf", import.meta.url)),
    );
    const parser = createParser({ adapters: [testPdfAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("sifreli.pdf", bytes),
      profile: testProfile,
      password: "yanlis",
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(events.some((event) => event.type === "error" && event.code === "WRONG_PASSWORD")).toBe(
      true,
    );
  });

  it("parola yoksa parola istediğini bildirir", async () => {
    const bytes = new Uint8Array(
      readFileSync(new URL("../../../fixtures/golden/pdf/sifreli.pdf", import.meta.url)),
    );
    const parser = createParser({ adapters: [testPdfAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("sifreli.pdf", bytes),
      profile: testProfile,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(
      events.some((event) => event.type === "error" && event.code === "PASSWORD_REQUIRED"),
    ).toBe(true);
  });

  it("aynı başlığı sonraki sayfada yeniden kullanır", async () => {
    const bytes = await makePdf({
      pages: [
        [row("01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10")],
        [row("01.02.2026 10:10:00", "05551112233", "05554445566", "SES", "MO", "00:00:20")],
      ],
    });
    const { records } = await runPdf(bytes);
    expect(records).toHaveLength(2);
    expect(records[1]?.kaynak.sayfa_no).toBe(2);
  });
});

async function makeScannedPdf(): Promise<Uint8Array> {
  const canvas = createCanvas(1500, 380);
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, 1500, 380);
  context.fillStyle = "#000000";
  context.font = "28px sans-serif";
  context.fillText("TARIH SAAT", 30, 50);
  context.fillText("ARAYAN", 400, 50);
  context.fillText("ARANAN", 680, 50);
  context.fillText("TUR", 950, 50);
  context.fillText("YON", 1060, 50);
  context.fillText("SURE", 1180, 50);
  context.fillText("01.02.2026 10:00:00", 30, 140);
  context.fillText("05551112233", 400, 140);
  context.fillText("05554445566", 680, 140);
  context.fillText("SES", 950, 140);
  context.fillText("MO", 1060, 140);
  context.fillText("00:01:05", 1180, 140);
  context.fillText("01.02.2026 10:05:00", 30, 230);
  context.fillText("05554445566", 400, 230);
  context.fillText("05551112233", 680, 230);
  context.fillText("SMS", 950, 230);
  context.fillText("MT", 1060, 230);
  context.fillText("00:00:30", 1180, 230);

  const png = canvas.toBuffer("image/png");
  const document = await PDFDocument.create();
  const image = await document.embedPng(png);
  const page = document.addPage([1500, 380]);
  page.drawImage(image, { x: 0, y: 0, width: 1500, height: 380 });
  return document.save();
}

const TURKCELL_HEADER_X = [84, 211, 348, 416, 466, 520];
const TURKCELL_VALUE_X = [84, 211, 348, 416, 433, 520];

async function makePdfTable(pages: readonly (readonly string[])[]): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  pages.forEach((rows, pageIndex) => {
    const page = document.addPage([595, 842]);
    if (pageIndex === 0) {
      page.drawText("ARAMA DEGERI:", { x: 60, y: 800, size: 8, font });
      page.drawText("MSISDN", { x: 140, y: 800, size: 8, font });
      page.drawText("ARAMA KRITERI:", { x: 60, y: 790, size: 8, font });
      page.drawText("05550000000", { x: 140, y: 790, size: 8, font });
      page.drawText("TESPIT EDILEN KAYIT SAYISI", { x: 60, y: 780, size: 8, font });
      page.drawText(String(pages.reduce((sum, pageRows) => sum + pageRows.length, 0)), {
        x: 200,
        y: 780,
        size: 8,
        font,
      });
      ["TIP", "ARAYAN", "ARANAN", "YONLENDIRME", "TARIH/SAAT", "SURE"].forEach((label, index) => {
        page.drawText(label, { x: TURKCELL_HEADER_X[index] ?? 84, y: 700, size: 8, font });
      });
    }
    rows.forEach((line, rowIndex) => {
      const y = 686 - rowIndex * 13;
      line.split("\t").forEach((value, index) => {
        if (value === "") return;
        page.drawText(value, { x: TURKCELL_VALUE_X[index] ?? 84, y, size: 7, font });
      });
    });
    page.drawText(`Sayfa ${pageIndex + 1}`, { x: 280, y: 40, size: 7, font });
  });
  return document.save();
}

describe("PDF metin tablosu", () => {
  it("başlık yalnız ilk sayfada olsa da sonraki sayfaları okur", async () => {
    const bytes = await makePdfTable([
      [
        "14\t05550000001\t05550000002\t\t15/01/2024 10:00:00\t120",
        "16\t05550000001\t05550000002\t\t15/01/2024 10:05:00\t60",
      ],
      [
        "18\t05550000002\t05550000001\t\t15/01/2024 10:10:00\t30",
        "90\t05550000001\t05550000002\t\t15/01/2024 10:15:00\t0",
      ],
    ]);
    const adapter = createPdfAdapter({ standardFontDataUrl: STANDARD_FONT_DATA_URL });
    const parser = createParser({ adapters: [adapter] });
    const run = await parser.createRun({
      input: bytesInputSource("test-pdf-tablo.pdf", bytes),
      profile: TEST_PDF_PROFILE,
      now: () => new Date("2026-02-01T00:00:00.000Z"),
    });
    const records: ExportRecord[] = [];
    const events: ParserEvent[] = [];
    for await (const event of run.events()) {
      events.push(event);
      if (event.type === "record") records.push(toExportRecord(event.record));
    }

    expect(records).toHaveLength(4);
    expect(records[0]?.kaynak.sayfa_no).toBe(1);
    expect(records[0]?.siniflandirma.ham_tip_kodu).toBe("14");
    expect(records[0]?.siniflandirma.kayit_turu).toBe("sesli");
    expect(records[0]?.siniflandirma.yon).toBe("giden");
    expect(records[0]?.zaman.baslangic_yerel).toBe("2024-01-15T10:00:00+03:00");
    expect(records[0]?.sure.saniye).toBe(120);
    expect(records[0]?.taraflar.arayan_e164).toBe("+905550000001");
    expect(records[1]?.siniflandirma.yon).toBe("giden");
    expect(records[2]?.kaynak.sayfa_no).toBe(2);
    expect(records[2]?.siniflandirma.ham_tip_kodu).toBe("18");
    expect(records[2]?.siniflandirma.yon).toBe("gelen");
    expect(records[3]?.siniflandirma.ham_tip_kodu).toBe("90");
    expect(records[3]?.siniflandirma.kayit_turu).toBe("sms");
    expect(records[3]?.siniflandirma.yon).toBe("bilinmiyor");
    expect(events.some((event) => event.type === "error" && event.code === "NOT_A_TABLE")).toBe(
      false,
    );
  });
});

describe("PDF OCR yedeği", () => {
  it("metin katmanı olmayan taranmış sayfayı yerel OCR ile incelemeye alır", async () => {
    const bytes = await makeScannedPdf();
    const langPath = fileURLToPath(
      new URL("../node_modules/@tesseract.js-data/eng/4.0.0_best_int", import.meta.url),
    );
    const engine = createTesseractOcrEngine({
      languages: ["eng"],
      langPath,
      cacheMethod: "none",
    });
    const adapter = createPdfAdapter({
      ocr: {
        engine,
        languages: ["eng"],
        minTextCharacters: 20,
        renderScale: 2,
        renderPage: async (page, scale) => {
          const viewport = page.getViewport({ scale });
          const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
          const context = canvas.getContext("2d");
          await page.render({
            canvasContext: context as unknown as CanvasRenderingContext2D,
            canvas: canvas as unknown as HTMLCanvasElement,
            viewport,
          }).promise;
          return new Uint8Array(canvas.toBuffer("image/png"));
        },
      },
    });

    try {
      const parser = createParser({ adapters: [adapter] });
      const run = await parser.createRun({
        input: bytesInputSource("taranmis.pdf", bytes),
        profile: testProfile,
        now: () => new Date("2026-02-01T00:00:00.000Z"),
        jobId: "00000000-0000-4000-8000-000000000001",
      });
      const records: ExportRecord[] = [];
      const events: ParserEvent[] = [];
      let manifest: Manifest | null = null;
      for await (const event of run.events()) {
        events.push(event);
        if (event.type === "record") records.push(toExportRecord(event.record));
        if (event.type === "complete") manifest = event.manifest;
      }

      expect(records).toHaveLength(2);
      expect(records.every((record) => record.kalite.durum === "inceleme")).toBe(true);
      expect(
        records.every((record) => record.kalite.uyari_kodlari.includes("OCR_RECORD_REVIEW")),
      ).toBe(true);
      expect(records[0]?.taraflar.arayan_e164).toBe("+905551112233");
      expect(records[0]?.siniflandirma.kayit_turu).toBe("sesli");
      expect(records[0]?.siniflandirma.yon).toBe("giden");
      expect(records[0]?.sure.saniye).toBe(65);
      expect(manifest).not.toBeNull();
      expect(manifest?.calisma_ortami.ocr_motoru).toBe("tesseract.js");
      expect(manifest?.calisma_ortami.ocr_dilleri).toContain("eng");
      expect(manifest?.kaynak_birimleri[0]?.ocr_kullanildi).toBe(true);
      expect(manifest?.ozet.sayim_mutabakati).not.toBe("farkli");
    } finally {
      await engine.terminate();
    }
  }, 120_000);

  it("OCR deneme sayısını maxOcrPages ile sınırlar", async () => {
    const document = await PDFDocument.create();
    document.addPage([600, 800]);
    document.addPage([600, 800]);
    document.addPage([600, 800]);
    const bytes = await document.save();

    let calls = 0;
    const engine: OcrEngine = {
      id: "fake-ocr",
      version: "1.0.0",
      languages: ["eng"],
      async recognize() {
        calls += 1;
        return {
          text: "",
          confidence: 0,
          lines: [],
          language: "eng",
          engineId: "fake-ocr",
          engineVersion: "1.0.0",
        };
      },
      async terminate() {},
    };
    const adapter = createPdfAdapter({
      ocr: {
        engine,
        renderPage: async () => new Uint8Array([1]),
      },
    });
    const parser = createParser({ adapters: [adapter] });
    const run = await parser.createRun({
      input: bytesInputSource("bos.pdf", bytes),
      profile: testProfile,
      limits: { maxOcrPages: 2 },
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);

    expect(calls).toBe(2);
    expect(
      events.filter((event) => event.type === "warning" && event.code === "OCR_PAGE_LIMIT"),
    ).toHaveLength(1);
  });
});

describe("PDF başlık önizlemesi", () => {
  it("gerçek başlık hücrelerini ve sütun eşlemesini döndürür", async () => {
    const bytes = await makePdf({
      pages: [[row("01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10")]],
    });
    const parser = createParser({ adapters: [testPdfAdapter] });
    const result = await parser.preview({
      input: bytesInputSource("kayitlar.pdf", bytes),
      profile: testProfile,
    });
    const unit = result.units[0];
    expect(unit?.kind).toBe("pdf_page");
    expect(unit?.headers).toEqual(HEADER);
    expect(unit?.headerRowIndex).toBe(1);
    expect(unit?.matchedFields).toEqual(
      expect.arrayContaining([
        "startDateTime",
        "caller",
        "callee",
        "rawTypeCode",
        "rawDirectionCode",
        "duration",
      ]),
    );
    expect(unit?.unmatchedColumns).toEqual([]);
    expect(result.warningCodes).not.toContain("HEADER_NOT_FOUND");
  });
});

describe("PDF bildirilen kayıt sayısı", () => {
  it("profil etiketli satırı okur, veri saymaz ve sayımı mutabık kılar", async () => {
    const document = await PDFDocument.create();
    const font = await document.embedFont(StandardFonts.Helvetica);
    const page = document.addPage([600, 800]);
    page.drawText("TESPIT EDILEN KAYIT SAYISI: 2", { x: 40, y: 760, size: 9, font });
    let y = 720;
    drawRow(page, font, y, HEADER);
    y -= 20;
    drawRow(
      page,
      font,
      y,
      row("01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10"),
    );
    y -= 20;
    drawRow(
      page,
      font,
      y,
      row("01.02.2026 10:05:00", "05554445566", "05551112233", "SMS", "MT", "00:00:00"),
    );
    const bytes = await document.save();

    const profile: OperatorProfile = {
      ...testProfile,
      reportedCountLabel: "Tespit edilen kayıt sayısı",
    };
    const parser = createParser({ adapters: [testPdfAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("kayitlar.pdf", bytes),
      profile,
      jobId: "00000000-0000-4000-8000-000000000000",
    });
    let manifest: Manifest | null = null;
    const reasons: string[] = [];
    for await (const event of run.events()) {
      if (event.type === "complete") manifest = event.manifest;
    }
    if (!manifest) throw new Error("complete olayı gelmedi");
    for (const item of manifest.atlanan_ogeler) reasons.push(item.neden_kodu);

    expect(reasons).toContain("REPORTED_COUNT");
    expect(manifest.ozet.aday_kayit_sayisi).toBe(2);
    expect(
      manifest.ozet.kabul_edilen_kayit_sayisi + manifest.ozet.inceleme_gerektiren_kayit_sayisi,
    ).toBe(2);
    expect(manifest.ozet.sayim_mutabakati).toBe("eslesti");
  });

  it("bildirilen sayı tutmazsa farklı olarak işaretler", async () => {
    const document = await PDFDocument.create();
    const font = await document.embedFont(StandardFonts.Helvetica);
    const page = document.addPage([600, 800]);
    page.drawText("TESPIT EDILEN KAYIT SAYISI: 5", { x: 40, y: 760, size: 9, font });
    let y = 720;
    drawRow(page, font, y, HEADER);
    y -= 20;
    drawRow(
      page,
      font,
      y,
      row("01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10"),
    );
    const bytes = await document.save();

    const profile: OperatorProfile = {
      ...testProfile,
      reportedCountLabel: "Tespit edilen kayıt sayısı",
    };
    const parser = createParser({ adapters: [testPdfAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("kayitlar.pdf", bytes),
      profile,
      jobId: "00000000-0000-4000-8000-000000000000",
    });
    let manifest: Manifest | null = null;
    for await (const event of run.events()) {
      if (event.type === "complete") manifest = event.manifest;
    }
    if (!manifest) throw new Error("complete olayı gelmedi");
    expect(manifest.ozet.sayim_mutabakati).toBe("farkli");
  });
});

const BOUNDARY_COLUMN_X = [40, 170, 300, 430];
const BOUNDARY_HEADER = ["Tarih Saat", "Arayan", "Aranan", "Süre"];

/** Sayfa sınırı testleri için dört sütunlu sentetik düzen; ürün profili değildir. */
const BOUNDARY_PROFILE: OperatorProfile = {
  ...testProfile,
  id: "test-pdf-sinir",
  organizationLabel: "Test PDF sayfa sınırı",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd/MM/yyyy HH:mm:ss",
  durationFormat: "hh:mm:ss",
  testedFormats: ["pdf"],
  columns: [
    { field: "startDateTime", aliases: ["tarih saat", "tarih/saat"] },
    { field: "caller", aliases: ["arayan"] },
    { field: "callee", aliases: ["aranan"] },
    { field: "duration", aliases: ["süre", "sure"] },
  ],
};

async function makeBoundaryPdf(pages: readonly (readonly string[])[]): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  pages.forEach((rows) => {
    const page = document.addPage([560, 800]);
    BOUNDARY_HEADER.forEach((label, index) => {
      page.drawText(label, { x: BOUNDARY_COLUMN_X[index] ?? 40, y: 740, size: 9, font });
    });
    rows.forEach((line, rowIndex) => {
      const y = 710 - rowIndex * 20;
      line.split("\t").forEach((value, index) => {
        if (value === "") return;
        page.drawText(value, { x: BOUNDARY_COLUMN_X[index] ?? 40, y, size: 9, font });
      });
    });
  });
  return document.save();
}

async function runBoundaryPdf(bytes: Uint8Array): Promise<RunResult> {
  const parser = createParser({ adapters: [testPdfAdapter] });
  const run = await parser.createRun({
    input: bytesInputSource("sinir.pdf", bytes),
    profile: BOUNDARY_PROFILE,
    now: () => new Date("2026-02-01T00:00:00.000Z"),
    jobId: "00000000-0000-4000-8000-000000000000",
  });
  const records: ExportRecord[] = [];
  const events: ParserEvent[] = [];
  let manifest: Manifest | null = null;
  for await (const event of run.events()) {
    events.push(event);
    if (event.type === "record") records.push(toExportRecord(event.record));
    if (event.type === "complete") manifest = event.manifest;
  }
  if (!manifest) throw new Error("complete olayı gelmedi");
  return { records, manifest, events };
}

describe("PDF sayfa sınırı", () => {
  it("tek ve çelişkisiz parçayı birleştirir, iki kaynak konumunu korur", async () => {
    const bytes = await makeBoundaryPdf([
      [["15/01/2024 10:00:00\t05550000001\t\t"].join("")],
      [["\t\t05550000002\t00:02:00"].join("")],
    ]);
    const { records, manifest, events } = await runBoundaryPdf(bytes);

    expect(records).toHaveLength(1);
    const merged = records[0]!;
    expect(merged.kaynak.sayfa_no).toBe(1);
    expect(merged.taraflar.arayan_ham).toBe("05550000001");
    expect(merged.taraflar.aranan_ham).toBe("05550000002");
    expect(merged.sure.saniye).toBe(120);
    expect(merged.kaynak.parca_konumlari).toHaveLength(2);
    expect(merged.kaynak.parca_konumlari?.[1]?.sayfa_no).toBe(2);
    expect(merged.kalite.uyari_kodlari).not.toContain("PAGE_BOUNDARY_FRAGMENT");
    expect(manifest.ozet.sayim_mutabakati).not.toBe("farkli");
    expect(manifest.atlanan_ogeler.some((item) => item.neden_kodu === "PAGE_BOUNDARY_MERGED")).toBe(
      true,
    );
    expect(events.some((event) => event.type === "error")).toBe(false);
  });

  it("tek aday yoksa birleştirmez ve kaydı incelemeye alır", async () => {
    const bytes = await makeBoundaryPdf([
      [["15/01/2024 10:00:00\t05550000001\t\t"].join("")],
      [["15/01/2024 11:00:00\t05550000003\t05550000004\t00:01:00"].join("")],
    ]);
    const { records, manifest } = await runBoundaryPdf(bytes);

    expect(records).toHaveLength(2);
    expect(records[0]?.kaynak.parca_konumlari).toBeUndefined();
    expect(records[0]?.kalite.uyari_kodlari).toContain("PAGE_BOUNDARY_FRAGMENT");
    expect(records[0]?.kalite.durum).toBe("inceleme");
    expect(records[1]?.kalite.uyari_kodlari).not.toContain("PAGE_BOUNDARY_FRAGMENT");
    expect(manifest.ozet.inceleme_gerektiren_kayit_sayisi).toBeGreaterThanOrEqual(1);
    expect(manifest.ozet.sayim_mutabakati).not.toBe("farkli");
  });
});
