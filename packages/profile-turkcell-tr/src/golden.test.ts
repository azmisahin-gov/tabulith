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
import { buildTurkcellFixturePdf, FIXTURE_REPORTED_COUNT, FIXTURE_ROWS } from "./fixture.js";
import {
  findTurkcellTrPdfProfile,
  turkcellTrPdfDictionary,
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

async function runFixture(options: { metadataAfterHeader?: boolean } = {}): Promise<RunResult> {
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
  it("profili tam doğrulanmış olarak sunar", () => {
    expect(turkcellTrPdfProfiles).toEqual([turkcellTrPdfProfile]);
    expect(findTurkcellTrPdfProfile("turkcell-tr-pdf")).toBe(turkcellTrPdfProfile);
    expect(findTurkcellTrPdfProfile("turkcell-tr")).toBeNull();
    expect(turkcellTrPdfVerification.level).toBe("full");
    expect(turkcellTrPdfVerification.provisional).toEqual([]);
    expect(turkcellTrPdfVerification.verified).toContain("columns");
    expect(turkcellTrPdfVerification.verified).toContain("dictionary");
    expect(turkcellTrPdfProfile.timezoneSource).toBe("source");
    expect(turkcellTrPdfProfile.durationFormat).toBe("seconds");
    expect(turkcellTrPdfProfile.dateTimeFormat).toBe("dd/MM/yyyy HH:mm:ss");
    expect(turkcellTrPdfProfile.reportedCountLabel).toBe("Tespit edilen kayıt sayısı");
    expect(turkcellTrPdfProfile.columns.map((column) => column.field)).toEqual([
      "rawTypeCode",
      "caller",
      "callee",
      "rawDirectionCode",
      "startDateTime",
      "duration",
    ]);
  });

  it("TİP kod lejantını tür ve yönle birlikte taşır", () => {
    const byCode = new Map(
      turkcellTrPdfDictionary.entries.map((entry) => [entry.rawCode, entry] as const),
    );
    expect(byCode.get("14")).toMatchObject({ recordType: "voice", direction: "outgoing" });
    expect(byCode.get("18")).toMatchObject({ recordType: "voice", direction: "incoming" });
    expect(byCode.get("40")).toMatchObject({ recordType: "voice", direction: "redirected" });
    expect(byCode.get("26")).toMatchObject({ recordType: "sms", direction: "incoming" });
    expect(byCode.get("50")).toMatchObject({ recordType: "mms" });
    // Açıklaması yön belirtmeyen kodlarda yön atanmaz.
    // Belge sahibi teyidiyle giden: 10 ve 90. Eş kodlar 30/80 yönsüz kalır.
    expect(byCode.get("10")).toMatchObject({ recordType: "voice", direction: "outgoing" });
    expect(byCode.get("90")).toMatchObject({ recordType: "sms", direction: "outgoing" });
    expect(byCode.get("30")?.direction).toBeUndefined();
    expect(byCode.get("80")?.direction).toBeUndefined();
    expect(byCode.get("99")).toBeUndefined();
  });

  it("sentetik dökümün sekiz kaydını sütun ve kod eşlemesiyle üretir", async () => {
    const { records } = await runFixture();
    expect(records).toHaveLength(FIXTURE_ROWS.length);

    const summary = records.map((record) => ({
      page: record.source.pageNumber,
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
        type: "voice",
        direction: "outgoing",
        rawType: "14",
        caller: "+905551110001",
        callee: "+905552220002",
        seconds: 37,
        local: "2023-09-17T08:34:49+03:00",
        utc: "2023-09-17T05:34:49.000Z",
        status: "accepted",
      },
      {
        page: 1,
        type: "voice",
        direction: "incoming",
        rawType: "18",
        caller: "+905552220002",
        callee: "+905553330003",
        seconds: 12,
        local: "2023-09-17T09:10:00+03:00",
        utc: "2023-09-17T06:10:00.000Z",
        status: "accepted",
      },
      {
        page: 1,
        type: "voice",
        direction: "outgoing",
        rawType: "10",
        caller: "+905553330003",
        callee: "+905554440004",
        seconds: 61,
        local: "2023-09-17T10:20:30+03:00",
        utc: "2023-09-17T07:20:30.000Z",
        status: "accepted",
      },
      {
        page: 2,
        type: "unknown",
        direction: "unknown",
        rawType: "99",
        caller: "+905554440004",
        callee: "+905555550005",
        seconds: 5,
        local: "2023-09-17T11:00:00+03:00",
        utc: "2023-09-17T08:00:00.000Z",
        status: "review",
      },
      {
        page: 2,
        type: "mms",
        direction: "unknown",
        rawType: "50",
        caller: "+905555550005",
        callee: "+905556660006",
        seconds: 0,
        local: "2023-09-17T12:00:00+03:00",
        utc: "2023-09-17T09:00:00.000Z",
        status: "review",
      },
      {
        page: 2,
        type: "voice",
        direction: "redirected",
        rawType: "40",
        caller: "+905556660006",
        callee: "+905557770007",
        seconds: 88,
        local: "2023-09-17T13:15:45+03:00",
        utc: "2023-09-17T10:15:45.000Z",
        status: "accepted",
      },
      {
        page: 3,
        type: "sms",
        direction: "incoming",
        rawType: "26",
        caller: "+905557770007",
        callee: "+905558880008",
        seconds: 0,
        local: "2023-09-18T14:00:00+03:00",
        utc: "2023-09-18T11:00:00.000Z",
        status: "accepted",
      },
      {
        page: 3,
        type: "sms",
        direction: "unknown",
        rawType: "80",
        caller: "+905558880008",
        callee: "+905559990009",
        seconds: 0,
        local: "2023-09-18T15:30:00+03:00",
        utc: "2023-09-18T12:30:00.000Z",
        status: "review",
      },
      {
        page: 3,
        type: "voice",
        direction: "outgoing",
        rawType: "14",
        caller: "+905559990009",
        callee: null,
        seconds: 120,
        local: "2023-09-19T09:00:00+03:00",
        utc: "2023-09-19T06:00:00.000Z",
        status: "accepted",
      },
      {
        page: 3,
        type: "sms",
        direction: "outgoing",
        rawType: "90",
        caller: "+905559990009",
        callee: null,
        seconds: 0,
        local: "2023-09-19T09:05:00+03:00",
        utc: "2023-09-19T06:05:00.000Z",
        status: "accepted",
      },
      {
        page: 3,
        type: "voice",
        direction: "outgoing",
        rawType: "14",
        caller: "+905559990009",
        callee: null,
        seconds: 5,
        local: "2023-09-19T09:10:00+03:00",
        utc: "2023-09-19T06:10:00.000Z",
        status: "review",
      },
      {
        page: 3,
        type: "sms",
        direction: "outgoing",
        rawType: "90",
        caller: "+905559990009",
        callee: "+17749934532",
        seconds: 0,
        local: "2023-09-19T09:15:00+03:00",
        utc: "2023-09-19T06:15:00.000Z",
        status: "accepted",
      },
    ]);
  });

  it("servis numarası ve kısa kodu bilgi olarak işaretler, incelemeye almaz", async () => {
    const { records } = await runFixture();
    const service = records.find((record) => record.parties.rawCallee === "908502022020");
    expect(service?.parties.calleeE164).toBeNull();
    expect(service?.quality.warningCodes).toContain("PHONE_SERVICE_NUMBER");
    expect(service?.quality.warningCodes).not.toContain("PHONE_INVALID");
    expect(service?.quality.status).toBe("accepted");

    const shortCode = records.find((record) => record.parties.rawCallee === "5721");
    expect(shortCode?.parties.calleeE164).toBeNull();
    expect(shortCode?.quality.warningCodes).toContain("PHONE_SHORT_CODE");
    expect(shortCode?.quality.status).toBe("accepted");

    // `00` + ülke kodu uluslararası numaradır; E.164 üretilir, kayıt sorunsuz kalır.
    const international = records.find((record) => record.parties.rawCallee === "0017749934532");
    expect(international?.parties.calleeE164).toBe("+17749934532");
    expect(international?.quality.warningCodes).toContain("PHONE_INTERNATIONAL");
    expect(international?.quality.status).toBe("accepted");

    // Abone planı dışı uzunluk gerçek hatadır; incelemede kalır.
    const broken = records.find((record) => record.parties.rawCallee === "905551112223344");
    expect(broken?.quality.warningCodes).toContain("PHONE_INVALID");
    expect(broken?.quality.status).toBe("review");
  });

  it("saat dilimini kaynaktan aldığı için TIMEZONE_ASSUMED üretmez", async () => {
    const { records } = await runFixture();
    for (const record of records) {
      expect(record.time.timezone).toBe("Europe/Istanbul");
      expect(record.time.timezoneSource).toBe("source");
      expect(record.quality.warningCodes).not.toContain("TIMEZONE_ASSUMED");
    }
  });

  it("bilinmeyen kodu uydurmaz, belirsiz yönü incelemeye ayırır", async () => {
    const { records } = await runFixture();
    const unknownType = records.filter((record) => record.classification.rawTypeCode === "99");
    expect(unknownType).toHaveLength(1);
    expect(unknownType[0]?.classification.recordType).toBe("unknown");
    expect(unknownType[0]?.classification.dictionaryId).toBeNull();
    expect(unknownType[0]?.quality.warningCodes).toContain("TYPE_CODE_UNKNOWN");
    expect(unknownType[0]?.quality.status).toBe("review");

    for (const code of ["50", "80"]) {
      const record = records.find((item) => item.classification.rawTypeCode === code);
      expect(record?.classification.direction).toBe("unknown");
      expect(record?.quality.warningCodes).toContain("DIRECTION_CODE_UNKNOWN");
      expect(record?.quality.status).toBe("review");
    }

    for (const code of ["14", "18", "40", "26", "10"]) {
      const record = records.find((item) => item.classification.rawTypeCode === code);
      expect(record?.quality.status).toBe("accepted");
      expect(record?.quality.warningCodes).toEqual([]);
    }
  });

  it("boş YÖNLENDİRME sütununu kaydırmadan tolere eder", async () => {
    const { records } = await runFixture();
    for (const record of records) {
      expect(record.classification.rawDirectionCode).toBeNull();
    }
    // Süre ve tarih doğru sütundan okunur; boş sütun kaydırmaya yol açmaz.
    expect(records[0]?.duration.seconds).toBe(37);
    expect(records[3]?.duration.seconds).toBe(5);
    expect(records[5]?.duration.seconds).toBe(88);
    expect(records[0]?.rawData.extractedLine).toBe(
      "14 5551110001 905552220002 17/09/2023 08:34:49 37",
    );
  });

  it("metadata satırlarını veri saymaz ve bildirilen toplamı okur", async () => {
    const { records, manifest } = await runFixture();
    // İlk sayfada ilk kayıt, başlık satırından sonra gelir.
    expect(records.filter((record) => record.source.pageNumber === 1)).toHaveLength(3);
    expect(records[0]?.source.pageLineNumber).toBe(10);
    const reasons = manifest.atlanan_ogeler.map((item) => item.neden_kodu);
    expect(reasons).toContain("REPORTED_COUNT");
    expect(reasons).toContain("HEADER_BLOCK");
    // Metadata satırı kayıt olarak üretilmedi.
    expect(
      records.some((record) => record.rawData.extractedLine?.includes("TESPIT EDILEN") ?? false),
    ).toBe(false);
    expect(manifest.ozet.sayim_mutabakati).toBe("eslesti");
  });

  it("bildirilen toplamı kabul edilen ve inceleme sayılarıyla eşleştirir", async () => {
    const { manifest } = await runFixture();
    const accepted = manifest.ozet.kabul_edilen_kayit_sayisi;
    const review = manifest.ozet.inceleme_gerektiren_kayit_sayisi;
    expect(accepted + review).toBe(FIXTURE_REPORTED_COUNT);
    expect(accepted).toBe(8);
    expect(review).toBe(4);
    expect(manifest.ozet.aday_kayit_sayisi).toBe(FIXTURE_REPORTED_COUNT);
    expect(manifest.ozet.sayim_mutabakati).toBe("eslesti");
    expect(manifest.profil.profil_kimligi).toBe("turkcell-tr-pdf");
  });

  it("tekrarlanan başlığı kayıt saymaz, başlığı sayfalar arasında taşır", async () => {
    const { records, manifest } = await runFixture();
    const headerSkips = manifest.atlanan_ogeler.filter((item) => item.neden_kodu === "HEADER_ROW");
    expect(headerSkips.map((item) => item.birim_adi)).toEqual(["sayfa 1", "sayfa 3"]);
    // İkinci sayfada başlık yok; kayıtlar ilk sayfanın başlığıyla üretilir.
    expect(records.filter((record) => record.source.pageNumber === 2)).toHaveLength(3);
  });

  it("son sayfadaki MMS, lejant ve 'kayıt bulunamadı' satırlarını veri saymaz", async () => {
    const { records, manifest } = await runFixture();
    expect(records.some((record) => record.source.pageNumber === 4)).toBe(false);
    const lastPageSkips = manifest.atlanan_ogeler.filter((item) => item.birim_adi === "sayfa 4");
    expect(lastPageSkips).toHaveLength(3);
    for (const item of lastPageSkips) {
      expect(["INFO_OR_LEGEND", "PROFILE_FOOTER", "FOOTER"]).toContain(item.neden_kodu);
    }
  });

  it("kaynak satırı muhasebesini tutar", async () => {
    const { manifest } = await runFixture();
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

  it("başlıktan sonra gelen numara içeren metadata satırını sahte kayda dönüştürmez", async () => {
    const { records, manifest } = await runFixture({ metadataAfterHeader: true });
    expect(records).toHaveLength(FIXTURE_ROWS.length);
    const metadataSkips = manifest.atlanan_ogeler.filter(
      (item) => item.birim_adi === "sayfa 3" && item.neden_kodu === "INFO_OR_LEGEND",
    );
    expect(metadataSkips).toHaveLength(1);
    expect(records.some((record) => record.source.pageNumber === 3)).toBe(true);
    expect(manifest.ozet.sayim_mutabakati).toBe("eslesti");
  });
});
