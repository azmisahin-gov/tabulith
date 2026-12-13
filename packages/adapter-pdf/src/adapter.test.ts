import { readFileSync } from "node:fs";
import { PDFDocument, StandardFonts, type PDFPage } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { bytesInputSource, createParser, type ParserEvent } from "@tabulith/parser-core";
import { telecomTrProfile } from "@tabulith/profile-telecom-tr";
import { toExportRecord, type ExportRecord, type Manifest } from "@tabulith/record-schema";
import { pdfAdapter } from "./adapter.js";

const COLUMN_X = [40, 150, 260, 360, 420, 490];
const HEADER = ["Tarih Saat", "Arayan", "Aranan", "Tur", "Yon", "Sure"];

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
  const parser = createParser({ adapters: [pdfAdapter] });
  const run = await parser.createRun({
    input: bytesInputSource(fileName, bytes),
    profile: telecomTrProfile,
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

  it("yanlış parolayı parola kırma denemeden reddeder", async () => {
    const bytes = new Uint8Array(
      readFileSync(new URL("../../../fixtures/golden/pdf/sifreli.pdf", import.meta.url)),
    );
    const parser = createParser({ adapters: [pdfAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("sifreli.pdf", bytes),
      profile: telecomTrProfile,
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
    const parser = createParser({ adapters: [pdfAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("sifreli.pdf", bytes),
      profile: telecomTrProfile,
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
