import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  bytesInputSource,
  createParser,
  type ParserEvent,
  type RecordDraft,
} from "@tabulith/parser-core";
import type { Manifest } from "@tabulith/record-schema";
import { createPdfAdapter } from "@tabulith/adapter-pdf";
import { buildTurkcellFixturePdf, FIXTURE_ROWS } from "./fixture.js";
import {
  findTurkcellTrPdfProfile,
  turkcellTrPdfProfile,
  turkcellTrPdfProfiles,
  turkcellTrPdfVerification,
} from "./index.js";

const STANDARD_FONT_DATA_URL = fileURLToPath(
  new URL("../../adapter-pdf/node_modules/pdfjs-dist/standard_fonts/", import.meta.url),
);

interface RunResult {
  records: RecordDraft[];
  events: ParserEvent[];
  manifest: Manifest;
}

async function runFixture(options: { legendAfterHeader?: boolean } = {}): Promise<RunResult> {
  const bytes = await buildTurkcellFixturePdf(options);
  const adapter = createPdfAdapter({ standardFontDataUrl: STANDARD_FONT_DATA_URL });
  const parser = createParser({ adapters: [adapter] });
  const run = await parser.createRun({
    input: bytesInputSource("turkcell-sentetik.pdf", bytes),
    profile: turkcellTrPdfProfile,
    now: () => new Date("2026-02-01T00:00:00.000Z"),
    jobId: "00000000-0000-4000-8000-000000000000",
  });

  const records: RecordDraft[] = [];
  const events: ParserEvent[] = [];
  let manifest: Manifest | null = null;
  for await (const event of run.events()) {
    events.push(event);
    if (event.type === "record") records.push(event.record);
    if (event.type === "complete") manifest = event.manifest;
  }
  if (!manifest) throw new Error("complete olayı gelmedi");
  return { records, events, manifest };
}

describe("Turkcell PDF profili — altın test", () => {
  it("profili kayıt defterinden çözer ve geçici alanları işaretler", () => {
    expect(turkcellTrPdfProfiles).toEqual([turkcellTrPdfProfile]);
    expect(findTurkcellTrPdfProfile("turkcell-tr-pdf")).toBe(turkcellTrPdfProfile);
    expect(findTurkcellTrPdfProfile("turkcell-tr")).toBeNull();
    expect(findTurkcellTrPdfProfile(null)).toBeNull();
    expect(turkcellTrPdfVerification.level).toBe("structure");
    expect(turkcellTrPdfVerification.provisional).toContain("columns");
    expect(turkcellTrPdfVerification.provisional).toContain("dictionary");
    expect(turkcellTrPdfProfile.dateTimeFormat).toBe("dd/MM/yyyy HH:mm:ss");
    expect(turkcellTrPdfProfile.testedFormats ?? turkcellTrPdfProfile.testedFormats).toEqual([
      "pdf",
    ]);
  });

  it("sentetik dökümün sekiz kaydını sütun ve kod eşlemesiyle üretir", async () => {
    const { records } = await runFixture();
    expect(records).toHaveLength(FIXTURE_ROWS.length);

    const summary = records.map((record) => ({
      page: record.source.pageNumber,
      line: record.source.pageLineNumber,
      type: record.classification.recordType,
      direction: record.classification.direction,
      rawType: record.classification.rawTypeCode,
      caller: record.parties.callerE164,
      callee: record.parties.calleeE164,
      seconds: record.duration.seconds,
      local: record.time.localStart,
      utc: record.time.utcStart,
      status: record.quality.status,
    }));

    expect(summary).toEqual([
      {
        page: 1,
        line: 5,
        type: "voice",
        direction: "unknown",
        rawType: "ARAMA",
        caller: "+905551110001",
        callee: "+905552220002",
        seconds: 65,
        local: "2026-01-05T09:15:00+03:00",
        utc: "2026-01-05T06:15:00.000Z",
        status: "review",
      },
      {
        page: 1,
        line: 6,
        type: "sms",
        direction: "unknown",
        rawType: "SMS",
        caller: "+905552220002",
        callee: "+905553330003",
        seconds: 0,
        local: "2026-01-05T10:42:31+03:00",
        utc: "2026-01-05T07:42:31.000Z",
        status: "review",
      },
      {
        page: 1,
        line: 7,
        type: "unknown",
        direction: "unknown",
        rawType: "14",
        caller: "+905553330003",
        callee: "+905554440004",
        seconds: 132,
        local: "2026-01-05T11:05:12+03:00",
        utc: "2026-01-05T08:05:12.000Z",
        status: "review",
      },
      {
        page: 2,
        line: 1,
        type: "unknown",
        direction: "unknown",
        rawType: "14",
        caller: "+905554440004",
        callee: "+905555550005",
        seconds: 47,
        local: "2026-01-06T08:00:05+03:00",
        utc: "2026-01-06T05:00:05.000Z",
        status: "review",
      },
      {
        page: 2,
        line: 2,
        type: "unknown",
        direction: "unknown",
        rawType: "99",
        caller: "+905555550005",
        callee: "+905551110001",
        seconds: 8,
        local: "2026-01-06T12:30:00+03:00",
        utc: "2026-01-06T09:30:00.000Z",
        status: "review",
      },
      {
        page: 2,
        line: 3,
        type: "voice",
        direction: "redirected",
        rawType: "ARAMA",
        caller: "+905551110001",
        callee: "+905556660006",
        seconds: 0,
        local: "2026-01-06T13:00:00+03:00",
        utc: "2026-01-06T10:00:00.000Z",
        status: "review",
      },
      {
        page: 3,
        line: 2,
        type: "mms",
        direction: "unknown",
        rawType: "MMS",
        caller: "+905556660006",
        callee: "+905557770007",
        seconds: 0,
        local: "2026-01-07T14:20:59+03:00",
        utc: "2026-01-07T11:20:59.000Z",
        status: "review",
      },
      {
        page: 3,
        line: 3,
        type: "data",
        direction: "unknown",
        rawType: "DATA",
        caller: "+905557770007",
        callee: "+905558880008",
        seconds: 1024,
        local: "2026-01-07T15:00:00+03:00",
        utc: "2026-01-07T12:00:00.000Z",
        status: "review",
      },
    ]);
  });

  it("profil saat dilimi varsayıldığı için her kaydı incelemeye ayırır", async () => {
    const { records } = await runFixture();
    for (const record of records) {
      expect(record.time.timezone).toBe("Europe/Istanbul");
      expect(record.time.timezoneSource).toBe("profile");
      expect(record.quality.warningCodes).toContain("TIMEZONE_ASSUMED");
    }
  });

  it("bilinmeyen sayısal tür kodunu uydurmaz, incelemeye ayırır", async () => {
    const { records } = await runFixture();
    const unknown = records.filter((record) => record.classification.rawTypeCode === "99");
    expect(unknown).toHaveLength(1);
    expect(unknown[0]?.classification.recordType).toBe("unknown");
    expect(unknown[0]?.classification.dictionaryId).toBeNull();
    expect(unknown[0]?.quality.warningCodes).toContain("TYPE_CODE_UNKNOWN");
  });

  it("boş yön hücresini kaydırmadan eksik hücre olarak korur", async () => {
    const { records } = await runFixture();
    // Dördüncü satırda YÖNLENDİRME hücresi boştur; süre 47 saniye kalmalıdır.
    expect(records[3]?.duration.seconds).toBe(47);
    expect(records[3]?.classification.rawDirectionCode).toBeNull();
    expect(records[3]?.rawData.extractedLine).toBe(
      "06/01/2026 08:00:05 05554440004 05555550005 14 47",
    );
  });

  it("tekrarlanan başlık satırını kayıt saymaz ve başlığı sayfalar arasında taşır", async () => {
    const { records, manifest } = await runFixture();
    const headerSkips = manifest.atlanan_ogeler.filter((item) => item.neden_kodu === "HEADER_ROW");
    expect(headerSkips).toHaveLength(2);
    expect(headerSkips.map((item) => item.birim_adi)).toEqual(["sayfa 1", "sayfa 3"]);
    // İkinci sayfada başlık yok; kayıtlar ilk sayfanın başlığıyla üretilir.
    expect(records.filter((record) => record.source.pageNumber === 2)).toHaveLength(3);
  });

  it("son sayfadaki 'kayıt bulunamadı' satırını ve bilgi satırlarını kayıt saymaz", async () => {
    const { records, manifest } = await runFixture();
    expect(records.some((record) => record.source.pageNumber === 4)).toBe(false);
    const reasons = new Set(manifest.atlanan_ogeler.map((item) => item.neden_kodu));
    expect(reasons.has("INFO_OR_LEGEND")).toBe(true);
    expect(reasons.has("HEADER_BLOCK")).toBe(true);
  });

  it("kaynak satırı muhasebesini tutar", async () => {
    const { manifest } = await runFixture();
    expect(manifest.ozet.aday_kayit_sayisi).toBe(FIXTURE_ROWS.length);
    expect(manifest.ozet.kabul_edilen_kayit_sayisi).toBe(0);
    expect(manifest.ozet.inceleme_gerektiren_kayit_sayisi).toBe(FIXTURE_ROWS.length);
    expect(manifest.ozet.sayim_mutabakati).toBe("karsilastirilamiyor");
    expect(manifest.profil.profil_kimligi).toBe("turkcell-tr-pdf");
    expect(manifest.kaynak_birimleri).toHaveLength(4);
    const totalLines = manifest.kaynak_birimleri.reduce(
      (sum, unit) => sum + unit.ham_satir_sayisi,
      0,
    );
    const accounted = manifest.kaynak_birimleri.reduce(
      (sum, unit) =>
        sum +
        unit.kabul_edilen_kayit_sayisi +
        unit.inceleme_gerektiren_kayit_sayisi +
        unit.baslik_satiri_sayisi +
        unit.altbilgi_ve_aciklama_satiri_sayisi +
        unit.bos_satir_sayisi +
        unit.atlanan_satir_sayisi +
        unit.reddedilen_aday_sayisi,
      0,
    );
    expect(accounted).toBe(totalLines);
  });

  it("başlıktan sonra gelen tarih aralıklı bilgi satırını sahte kayda dönüştürmez", async () => {
    const { records, manifest } = await runFixture({ legendAfterHeader: true });
    expect(records).toHaveLength(FIXTURE_ROWS.length);
    const legendSkips = manifest.atlanan_ogeler.filter(
      (item) => item.birim_adi === "sayfa 3" && item.neden_kodu === "INFO_OR_LEGEND",
    );
    expect(legendSkips).toHaveLength(1);
  });
});
