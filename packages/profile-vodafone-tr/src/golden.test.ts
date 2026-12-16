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
  it("profili tam doğrulanmış olarak sunar", () => {
    expect(vodafoneTrXlsxProfiles).toEqual([vodafoneTrXlsxProfile]);
    expect(findVodafoneTrXlsxProfile("vodafone-tr-xlsx")).toBe(vodafoneTrXlsxProfile);
    expect(findVodafoneTrXlsxProfile("vodafone-tr")).toBeNull();
    expect(vodafoneTrXlsxProfile.version).toBe("1.1.3");
    expect(vodafoneTrXlsxProfile.testedFormats).toEqual(["xlsx"]);
    expect(vodafoneTrXlsxProfile.headerRow).toBe(3);
    expect(vodafoneTrXlsxProfile.timezone).toBe("Europe/Istanbul");
    expect(vodafoneTrXlsxProfile.timezoneSource).toBe("user");
    expect(vodafoneTrXlsxProfile.dateFormat).toBe("dd/MM/yyyy");
    expect(vodafoneTrXlsxProfile.timeFormat).toBe("HH:mm:ss");
    expect(vodafoneTrXlsxProfile.dateTimeFormat).toBe("dd/MM/yyyy HH:mm:ss");
    expect(vodafoneTrXlsxProfile.durationFormat).toBe("seconds");
    expect(vodafoneTrXlsxProfile.reportedCountLabel).toBeNull();
    expect(vodafoneTrXlsxProfile.footerPatterns).toEqual([
      "vodafone çıkışlı arama",
      "vodafone çıkışlı sms",
    ]);
    expect(vodafoneTrXlsxProfile.columns.map((column) => column.field)).toEqual([
      "rawTypeCode",
      "caller",
      "callee",
      "startDateTime",
      "duration",
    ]);
  });

  it("TİP kod lejantını sözlüğe taşır, lejant dışı kod uydurmaz", () => {
    expect(vodafoneTrXlsxDictionary.entries).toEqual([
      {
        rawCode: "01",
        recordType: "voice",
        direction: "outgoing",
        description: "VODAFONE ÇIKIŞLI ARAMA",
      },
      {
        rawCode: "31",
        recordType: "sms",
        direction: "outgoing",
        description: "VODAFONE ÇIKIŞLI SMS",
      },
    ]);
    expect(vodafoneTrXlsxProfile.dictionary).toBe(vodafoneTrXlsxDictionary);
  });

  it("doğrulama düzeyini full yapar, yalnız bildirilen sayıyı geçici bırakır", () => {
    expect(vodafoneTrXlsxVerification.level).toBe("full");
    expect(vodafoneTrXlsxVerification.provisional).toEqual(["reportedCountLabel"]);
    for (const field of [
      "columns",
      "dateFormat",
      "timeFormat",
      "dateTimeFormat",
      "durationFormat",
      "timezone",
      "dictionary",
      "footerPatterns",
      "worksheetLayout",
      "reportedCountScope",
      "testedFormats",
    ]) {
      expect(vodafoneTrXlsxVerification.verified).toContain(field);
    }
    expect(vodafoneTrXlsxVerification.note).toContain("Europe/Istanbul");
    expect(vodafoneTrXlsxVerification.note).toContain("sayım mutabakatı");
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
      type: "voice",
      direction: "outgoing",
      dictionaryId: "vodafone-tr-xlsx",
      caller: "05551110001",
      callerE164: "+905551110001",
      callee: "05552220002",
      calleeE164: "+905552220002",
      local: "2026-01-05T09:00:00+03:00",
      utc: "2026-01-05T06:00:00.000Z",
      timezoneSource: "user",
      durationRaw: "37",
      durationSeconds: 37,
      status: "accepted",
    });
  });

  it("01 ve 31 kodlarını tür ve yön olarak eşler", async () => {
    const { records } = await runFixture({});
    const voice = records.filter((record) => record.classification.rawTypeCode === "01");
    const sms = records.filter((record) => record.classification.rawTypeCode === "31");
    expect(voice.length).toBeGreaterThan(0);
    expect(sms.length).toBeGreaterThan(0);
    for (const record of voice) {
      expect(record.classification.recordType).toBe("voice");
      expect(record.classification.direction).toBe("outgoing");
      expect(record.classification.dictionaryId).toBe("vodafone-tr-xlsx");
      expect(record.classification.dictionaryVersion).toBe("2.0.0");
      expect(record.quality.warningCodes).not.toContain("TYPE_CODE_UNKNOWN");
      expect(record.quality.warningCodes).not.toContain("DIRECTION_CODE_UNKNOWN");
    }
    for (const record of sms) {
      expect(record.classification.recordType).toBe("sms");
      expect(record.classification.direction).toBe("outgoing");
      expect(record.quality.warningCodes).not.toContain("TYPE_CODE_UNKNOWN");
    }
  });

  it("süreyi tamsayı saniye olarak okur", async () => {
    const { records } = await runFixture({});
    const seconds = records.map((record) => [record.duration.raw, record.duration.seconds]);
    expect(seconds).toEqual([
      ["37", 37],
      ["12", 12],
      ["0", 0],
      ["61", 61],
      [null, null],
      ["5", 5],
      ["120", 120],
      ["88", 88],
    ]);
    for (const record of records) {
      expect(record.quality.warningCodes).not.toContain("DURATION_AMBIGUOUS");
      expect(record.quality.warningCodes).not.toContain("DURATION_INVALID");
    }
    // Ham değer korunur; normalize değer ham değerin yerine yazılmaz.
    expect(records[0]?.rawData.cells).toHaveLength(6);
  });

  it("tarihi gün/ay/yıl sırasıyla okur ve saat dilimini kullanıcı teyidiyle uygular", async () => {
    const { records } = await runFixture({});
    // 05/01/2026 gün/ay/yıl; ay/gün okunsaydı 2026-05-01 olurdu.
    expect(records[0]?.time.localStart).toBe("2026-01-05T09:00:00+03:00");
    // 25/01/2026 ay/gün olarak okunamaz; sıra doğrulanmıştır.
    const lateDay = records.find(
      (record) => record.classification.rawTypeCode === "31" && record.source.rowNumber === 11,
    );
    expect(lateDay?.time.localStart).toBe("2026-01-25T14:00:00+03:00");
    expect(lateDay?.time.utcStart).toBe("2026-01-25T11:00:00.000Z");

    for (const record of records) {
      expect(record.time.timezone).toBe("Europe/Istanbul");
      expect(record.time.timezoneSource).toBe("user");
      // Saat dilimi belgede yok; kullanıcı teyidi bilgi kodu olarak işaretlenir.
      expect(record.quality.warningCodes).toContain("TIMEZONE_USER_CONFIRMED");
      expect(record.quality.warningCodes).not.toContain("TIMEZONE_ASSUMED");
    }
  });

  it("kullanıcı teyitli saat diliminde kod eşlemesi kaydı sorunsuz bırakır", async () => {
    const { records } = await runFixture({});
    for (const record of records) {
      const code = record.classification.rawTypeCode;
      if (code === "01" || code === "31") {
        expect(record.quality.status).toBe("accepted");
        expect(record.quality.warningCodes).toContain("TIMEZONE_USER_CONFIRMED");
        expect(record.quality.warningCodes).not.toContain("TYPE_CODE_UNKNOWN");
        expect(record.quality.warningCodes).not.toContain("DIRECTION_CODE_UNKNOWN");
      }
    }
    // Lejantta olmayan kod incelemede kalır.
    const unknownCode = records.find((record) => record.classification.rawTypeCode === "99");
    expect(unknownCode?.quality.status).toBe("review");
    expect(unknownCode?.quality.warningCodes).toContain("TYPE_CODE_UNKNOWN");
    expect(unknownCode?.quality.warningCodes).toContain("DIRECTION_CODE_UNKNOWN");
    expect(unknownCode?.quality.warningCodes).toContain("TIMEZONE_USER_CONFIRMED");
  });

  it("boş hücreleri kaydırmadan korur", async () => {
    const { records } = await runFixture({});
    const emptyCallee = records.find((record) => record.parties.rawCaller === "05555550005");
    expect(emptyCallee?.parties.rawCallee).toBeNull();
    expect(emptyCallee?.parties.calleeE164).toBeNull();
    expect(emptyCallee?.duration.raw).toBe("61");
    expect(emptyCallee?.duration.seconds).toBe(61);
    expect(emptyCallee?.time.localStart).toBe("2026-01-05T10:30:00+03:00");
    expect(emptyCallee?.classification.recordType).toBe("sms");

    const emptyCaller = records.find((record) => record.parties.rawCallee === "05558880008");
    expect(emptyCaller?.parties.rawCaller).toBeNull();
    expect(emptyCaller?.parties.callerE164).toBeNull();

    const emptyType = records.find((record) => record.parties.rawCaller === "05556660006");
    expect(emptyType?.classification.rawTypeCode).toBeNull();
    expect(emptyType?.classification.recordType).toBe("unknown");
    expect(emptyType?.duration.raw).toBeNull();
    expect(emptyType?.duration.seconds).toBeNull();
    expect(emptyType?.quality.warningCodes).toContain("TYPE_CODE_UNKNOWN");
  });

  it("bilinmeyen kodu incelemeye ayırır, servis numarasını ayırt eder", async () => {
    const { records } = await runFixture({});
    const unknownCode = records.find((record) => record.classification.rawTypeCode === "99");
    expect(unknownCode?.classification.recordType).toBe("unknown");
    expect(unknownCode?.classification.direction).toBe("unknown");
    expect(unknownCode?.classification.dictionaryId).toBeNull();
    expect(unknownCode?.quality.warningCodes).toContain("TYPE_CODE_UNKNOWN");
    expect(unknownCode?.quality.warningCodes).toContain("DIRECTION_CODE_UNKNOWN");
    expect(unknownCode?.quality.status).toBe("review");

    const service = records.find((record) => record.parties.rawCallee === "908502022020");
    expect(service?.parties.calleeE164).toBeNull();
    expect(service?.quality.warningCodes).toContain("PHONE_SERVICE_NUMBER");
    expect(service?.quality.warningCodes).not.toContain("PHONE_INVALID");
  });

  it("metadata ve lejant satırlarını veri saymaz", async () => {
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
      type: "voice",
      direction: "outgoing",
      durationSeconds: 37,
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
    expect(encrypted.manifest?.kaynak_birimleri[0]?.altbilgi_ve_aciklama_satiri_sayisi).toBe(2);
    expect(encrypted.manifest?.kaynak_birimleri[0]?.aday_satir_sayisi).toBe(FIXTURE_RECORD_COUNT);
  });

  it("BIFF8 XLS şifrelemesini desteklenmiş gibi göstermez", () => {
    // Profil yalnız XLSX biçimini test etti; XLS biçimi `testedFormats` dışındadır.
    expect(vodafoneTrXlsxProfile.testedFormats).not.toContain("xls");
    expect(vodafoneTrXlsxProfile.testedFormats).not.toContain("csv");
    expect(vodafoneTrXlsxProfile.testedFormats).not.toContain("pdf");
    expect(FIXTURE_ROWS).toHaveLength(FIXTURE_RECORD_COUNT);
  });
});
