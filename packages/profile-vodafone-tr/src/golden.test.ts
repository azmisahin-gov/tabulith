import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  bytesInputSource,
  createParser,
  type ParserEvent,
  type RecordDraft,
} from "@tabulith/parser-core";
import type { Manifest } from "@tabulith/record-schema";
import { xlsxAdapter } from "@tabulith/adapter-xlsx";
import {
  buildVodafoneFixtureXlsx,
  FIXTURE_HEADER,
  FIXTURE_PASSWORD,
  FIXTURE_RECORD_COUNT,
  FIXTURE_ROWS,
  FIXTURE_SHEET_NAME,
} from "./fixture.js";
import {
  findVodafoneTrXlsxProfile,
  vodafoneTrXlsxDictionary,
  vodafoneTrXlsxProfile,
  vodafoneTrXlsxProfiles,
  vodafoneTrXlsxVerification,
} from "./index.js";

function encryptedFixtureBytes(): Uint8Array {
  return new Uint8Array(
    readFileSync(new URL("../fixtures/vodafone-sentetik-sifreli.xlsx", import.meta.url)),
  );
}

interface RunResult {
  records: RecordDraft[];
  events: ParserEvent[];
  manifest: Manifest | null;
}

async function runFixture(options: {
  encrypted?: boolean;
  password?: string;
  fileName?: string;
}): Promise<RunResult> {
  const bytes = options.encrypted === true ? encryptedFixtureBytes() : buildVodafoneFixtureXlsx();
  const fileName =
    options.fileName ?? (options.encrypted === true ? "vodafone-sifreli.xlsx" : "vodafone.xlsx");
  const parser = createParser({ adapters: [xlsxAdapter] });
  const run = await parser.createRun({
    input: bytesInputSource(fileName, bytes),
    profile: vodafoneTrXlsxProfile,
    now: () => new Date("2026-02-01T00:00:00.000Z"),
    jobId: "00000000-0000-4000-8000-000000000000",
    ...(options.password !== undefined ? { password: options.password } : {}),
  });

  const records: RecordDraft[] = [];
  const events: ParserEvent[] = [];
  let manifest: Manifest | null = null;
  for await (const event of run.events()) {
    events.push(event);
    if (event.type === "record") records.push(event.record);
    if (event.type === "complete") manifest = event.manifest;
  }
  return { records, events, manifest };
}

function summary(record: RecordDraft): Record<string, unknown> {
  return {
    sheet: record.source.sheetName,
    row: record.source.rowNumber,
    rawType: record.classification.rawTypeCode,
    type: record.classification.recordType,
    direction: record.classification.direction,
    dictionaryId: record.classification.dictionaryId,
    caller: record.parties.rawCaller,
    callerE164: record.parties.callerE164,
    callee: record.parties.rawCallee,
    calleeE164: record.parties.calleeE164,
    local: record.time.localStart,
    utc: record.time.utcStart,
    timezoneSource: record.time.timezoneSource,
    durationRaw: record.duration.raw,
    durationSeconds: record.duration.seconds,
    status: record.quality.status,
  };
}

describe("Vodafone TR XLSX profili — altın test", () => {
  it("profili yapı düzeyinde doğrulanmış olarak sunar", () => {
    expect(vodafoneTrXlsxProfiles).toEqual([vodafoneTrXlsxProfile]);
    expect(findVodafoneTrXlsxProfile("vodafone-tr-xlsx")).toBe(vodafoneTrXlsxProfile);
    expect(findVodafoneTrXlsxProfile("vodafone-tr")).toBeNull();
    expect(vodafoneTrXlsxProfile.version).toBe("1.0.0");
    expect(vodafoneTrXlsxProfile.testedFormats).toEqual(["xlsx"]);
    expect(vodafoneTrXlsxProfile.headerRow).toBe(3);
    expect(vodafoneTrXlsxProfile.timezone).toBe("Europe/Istanbul");
    expect(vodafoneTrXlsxProfile.timezoneSource).toBe("profile");
    expect(vodafoneTrXlsxProfile.dateTimeFormat).toBe("dd/MM/yyyy HH:mm:ss");
    expect(vodafoneTrXlsxProfile.durationFormat).toBeNull();
    expect(vodafoneTrXlsxProfile.reportedCountLabel).toBeNull();
    expect(vodafoneTrXlsxProfile.columns.map((column) => column.field)).toEqual([
      "rawTypeCode",
      "caller",
      "callee",
      "startDateTime",
      "duration",
    ]);
  });

  it("eksik bilgiyi geçici olarak işaretler, kod uydurmaz", () => {
    expect(vodafoneTrXlsxVerification.level).toBe("structure");
    expect(vodafoneTrXlsxVerification.verified).toContain("columns");
    expect(vodafoneTrXlsxVerification.provisional).toContain("dictionary");
    expect(vodafoneTrXlsxVerification.provisional).toContain("durationFormat");
    expect(vodafoneTrXlsxVerification.provisional).toContain("timezone");
    expect(vodafoneTrXlsxDictionary.entries).toEqual([]);
  });

  it("sentetik dökümün sekiz kaydını sütun eşlemesiyle üretir", async () => {
    const { records, manifest } = await runFixture({});
    expect(records).toHaveLength(FIXTURE_RECORD_COUNT);
    expect(manifest).not.toBeNull();

    const first = summary(records[0]!);
    expect(first).toEqual({
      sheet: FIXTURE_SHEET_NAME,
      row: 4,
      rawType: "01",
      type: "unknown",
      direction: "unknown",
      dictionaryId: null,
      caller: "05551110001",
      callerE164: "+905551110001",
      callee: "05552220002",
      calleeE164: "+905552220002",
      local: "2026-01-05T09:00:00+03:00",
      utc: "2026-01-05T06:00:00.000Z",
      timezoneSource: "profile",
      durationRaw: "37",
      durationSeconds: null,
      status: "review",
    });

    // TİP lejantı gelmediği için sözlük boştur: tür ve yön bilinmiyor kalır.
    for (const record of records) {
      expect(record.classification.recordType).toBe("unknown");
      expect(record.classification.direction).toBe("unknown");
      expect(record.classification.dictionaryId).toBeNull();
      expect(record.quality.warningCodes).toContain("TYPE_CODE_UNKNOWN");
      expect(record.quality.warningCodes).toContain("DIRECTION_CODE_UNKNOWN");
      expect(record.quality.status).toBe("review");
    }
  });

  it("tahmin etmez: süre biçimi ve saat dilimi geçici olduğu için uyarı üretir", async () => {
    const { records } = await runFixture({});
    for (const record of records) {
      expect(record.time.timezone).toBe("Europe/Istanbul");
      expect(record.time.timezoneSource).toBe("profile");
      expect(record.quality.warningCodes).toContain("TIMEZONE_ASSUMED");
      expect(record.duration.seconds).toBeNull();
      if (record.duration.raw !== null) {
        // Biçim doğrulanmadığı için değer okunmaz, yalnız ham değer korunur.
        expect(record.quality.warningCodes).toContain("DURATION_AMBIGUOUS");
      }
    }
    // Ham değer korunur; normalize değer ham değerin yerine yazılmaz.
    expect(records[0]?.duration.raw).toBe("37");
    expect(records[0]?.rawData.cells).toHaveLength(6);
  });

  it("boş hücreleri kaydırmadan korur", async () => {
    const { records } = await runFixture({});
    const emptyCallee = records.find((record) => record.parties.rawCaller === "05555550005");
    expect(emptyCallee?.parties.rawCallee).toBeNull();
    expect(emptyCallee?.parties.calleeE164).toBeNull();
    expect(emptyCallee?.duration.raw).toBe("61");
    expect(emptyCallee?.time.localStart).toBe("2026-01-05T10:30:00+03:00");

    const emptyCaller = records.find((record) => record.parties.rawCallee === "05558880008");
    expect(emptyCaller?.parties.rawCaller).toBeNull();
    expect(emptyCaller?.parties.callerE164).toBeNull();

    const emptyType = records.find((record) => record.parties.rawCaller === "05556660006");
    expect(emptyType?.classification.rawTypeCode).toBeNull();
    expect(emptyType?.duration.raw).toBeNull();
    expect(emptyType?.quality.warningCodes).toContain("TYPE_CODE_UNKNOWN");
  });

  it("bilinmeyen kodu ve servis numarasını ayırır", async () => {
    const { records } = await runFixture({});
    const unknownCode = records.find((record) => record.classification.rawTypeCode === "77");
    expect(unknownCode?.classification.recordType).toBe("unknown");
    expect(unknownCode?.quality.warningCodes).toContain("TYPE_CODE_UNKNOWN");

    const service = records.find((record) => record.parties.rawCallee === "908502022020");
    expect(service?.parties.calleeE164).toBeNull();
    expect(service?.quality.warningCodes).toContain("PHONE_SERVICE_NUMBER");
    expect(service?.quality.warningCodes).not.toContain("PHONE_INVALID");
  });

  it("metadata, lejant ve toplam satırlarını veri saymaz", async () => {
    const { records, manifest } = await runFixture({});
    expect(records.some((record) => record.source.rowNumber === 1)).toBe(false);
    expect(records.some((record) => record.source.rowNumber === 2)).toBe(false);
    expect(records.some((record) => record.source.rowNumber === 3)).toBe(false);
    const lastDataRow = 3 + FIXTURE_RECORD_COUNT;
    expect(records.some((record) => (record.source.rowNumber ?? 0) > lastDataRow)).toBe(false);

    const unit = manifest?.kaynak_birimleri[0];
    expect(unit?.baslik_satiri_sayisi).toBe(3);
    expect(unit?.altbilgi_ve_aciklama_satiri_sayisi).toBe(2);
    expect(unit?.aday_satir_sayisi).toBe(FIXTURE_RECORD_COUNT);
    expect(manifest?.ozet.sayim_mutabakati).toBe("karsilastirilamiyor");
    expect(manifest?.profil.profil_kimligi).toBe("vodafone-tr-xlsx");
  });

  it("kaynak satırı muhasebesini tutar", async () => {
    const { manifest } = await runFixture({});
    const unit = manifest?.kaynak_birimleri[0];
    expect(unit?.ham_satir_sayisi).toBe(3 + FIXTURE_RECORD_COUNT + 2);
    const accounted =
      (unit?.kabul_edilen_kayit_sayisi ?? 0) +
      (unit?.inceleme_gerektiren_kayit_sayisi ?? 0) +
      (unit?.baslik_satiri_sayisi ?? 0) +
      (unit?.altbilgi_ve_aciklama_satiri_sayisi ?? 0) +
      (unit?.bos_satir_sayisi ?? 0) +
      (unit?.atlanan_satir_sayisi ?? 0) +
      (unit?.reddedilen_aday_sayisi ?? 0);
    expect(accounted).toBe(unit?.ham_satir_sayisi);
  });

  it("başlık satırını rapordaki başlıklarla eşler", async () => {
    const { records } = await runFixture({});
    expect(FIXTURE_HEADER).toHaveLength(6);
    for (const record of records) {
      expect(record.rawData.cells?.map((cell) => cell.index)).toEqual([0, 1, 2, 3, 4, 5]);
    }
  });
});

describe("Vodafone TR XLSX profili — şifreli OOXML", () => {
  it("Agile şifreli dosyayı sentetik parolayla çözer", async () => {
    const { records, manifest } = await runFixture({
      encrypted: true,
      password: FIXTURE_PASSWORD,
    });
    expect(records).toHaveLength(FIXTURE_RECORD_COUNT);
    expect(summary(records[0]!)).toMatchObject({
      row: 4,
      callerE164: "+905551110001",
      calleeE164: "+905552220002",
      local: "2026-01-05T09:00:00+03:00",
    });
    expect(manifest?.kaynak_dosya.sifreli).toBe(true);
    expect(manifest?.kaynak_dosya.sifreleme_yontemi).toContain("Agile");
    expect(JSON.stringify(manifest)).not.toContain(FIXTURE_PASSWORD);
  });

  it("parola verilmezse PASSWORD_REQUIRED üretir", async () => {
    const { records, events } = await runFixture({ encrypted: true });
    expect(records).toHaveLength(0);
    expect(
      events.some((event) => event.type === "error" && event.code === "PASSWORD_REQUIRED"),
    ).toBe(true);
  });

  it("yanlış parolada WRONG_PASSWORD üretir ve kayıt üretmez", async () => {
    const { records, events } = await runFixture({
      encrypted: true,
      password: "yanlis-sentetik-parola",
    });
    expect(records).toHaveLength(0);
    expect(events.some((event) => event.type === "error" && event.code === "WRONG_PASSWORD")).toBe(
      true,
    );
    expect(JSON.stringify(events)).not.toContain("yanlis-sentetik-parola");
  });

  it("şifreli fixture satır değerlerini şifresiz fixture ile aynı üretir", async () => {
    const plain = await runFixture({});
    const encrypted = await runFixture({ encrypted: true, password: FIXTURE_PASSWORD });
    expect(encrypted.records.map(summary)).toEqual(plain.records.map(summary));
  });

  it("BIFF8 XLS şifrelemesini desteklenmiş gibi göstermez", () => {
    // Profil yalnız XLSX biçimini test etti; XLS biçimi `testedFormats` dışındadır.
    expect(vodafoneTrXlsxProfile.testedFormats).not.toContain("xls");
    expect(vodafoneTrXlsxProfile.testedFormats).not.toContain("csv");
    expect(vodafoneTrXlsxProfile.testedFormats).not.toContain("pdf");
    expect(FIXTURE_ROWS).toHaveLength(FIXTURE_RECORD_COUNT);
  });
});
