import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PARSER_VERSION } from "./parser.js";
import type { FileFormat } from "@tabulith/record-schema";
import { ParserError } from "./errors.js";
import { bytesInputSource } from "./input.js";
import { createParser } from "./parser.js";
import type {
  AdapterEvent,
  ParserAdapter,
  ParserEvent,
  RecordDraft,
  UnitDescriptor,
} from "./types.js";

function draft(overrides: Partial<RecordDraft> = {}): RecordDraft {
  return {
    source: {
      logicalRecordNumber: 2,
      physicalLineStart: 2,
      physicalLineEnd: 2,
    },
    classification: {
      rawTypeCode: "SES",
      recordType: "voice",
      rawDirectionCode: "MO",
      direction: "outgoing",
      dictionaryId: "test",
      dictionaryVersion: "1.0.0",
    },
    parties: {
      rawCaller: "0555 111 22 33",
      rawCallee: null,
      callerE164: "+905551112233",
      calleeE164: null,
    },
    time: {
      rawStart: "01.02.2026 10:00:00",
      localStart: "2026-02-01T10:00:00+03:00",
      utcStart: "2026-02-01T07:00:00.000Z",
      timezone: "Europe/Istanbul",
      timezoneSource: "profile",
    },
    duration: { raw: "00:00:10", seconds: 10 },
    dataVolume: null,
    rawData: { extractedLine: "ornek", cells: null },
    quality: { status: "accepted", warningCodes: [] },
    ...overrides,
  };
}

function unit(rawLineCount: number): UnitDescriptor {
  return {
    kind: "csv",
    name: "test.csv",
    pageNumber: null,
    sheetIndex: null,
    rawLineCount,
  };
}

function fakeAdapter(
  events: readonly AdapterEvent[],
  options: { id?: string; score?: number; format?: FileFormat; fail?: Error } = {},
): ParserAdapter {
  const format = options.format ?? "csv";
  return {
    id: options.id ?? "fake",
    version: "1.0.0",
    supportedFormats: [format],
    capabilities: {
      password: false,
      ocr: false,
      streaming: true,
      worker: true,
      formats: [format],
    },
    async probe() {
      return { score: options.score ?? 100, format, reasonCodes: [] };
    },
    async *parse() {
      if (options.fail) throw options.fail;
      for (const event of events) yield event;
    },
  };
}

async function collect(
  adapter: ParserAdapter,
  fileName = "test.csv",
  mimeType?: string,
): Promise<ParserEvent[]> {
  const parser = createParser({ adapters: [adapter] });
  const run = await parser.createRun({
    input: bytesInputSource(fileName, new TextEncoder().encode("veri")),
    profile: null,
    now: () => new Date("2026-02-01T00:00:00.000Z"),
    ...(mimeType !== undefined ? { mimeType } : {}),
  });
  const events: ParserEvent[] = [];
  for await (const event of run.events()) events.push(event);
  return events;
}

describe("createParser hata yolları", () => {
  it("adaptör yoksa açık hata üretir", async () => {
    const parser = createParser({ adapters: [] });
    const run = await parser.createRun({
      input: bytesInputSource("test.csv", new Uint8Array([1])),
      profile: null,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(
      events.some((event) => event.type === "error" && event.code === "UNSUPPORTED_FORMAT"),
    ).toBe(true);
  });

  it("eşit olasılıklı adaptörlerde karar vermez", async () => {
    const parser = createParser({
      adapters: [fakeAdapter([], { id: "a" }), fakeAdapter([], { id: "b" })],
    });
    const run = await parser.createRun({
      input: bytesInputSource("test.csv", new Uint8Array([1])),
      profile: null,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(
      events.some((event) => event.type === "error" && event.code === "ADAPTER_AMBIGUOUS"),
    ).toBe(true);
  });

  it("dosya boyutu sınırını uygular", async () => {
    const parser = createParser({ adapters: [fakeAdapter([])] });
    const run = await parser.createRun({
      input: bytesInputSource("test.csv", new TextEncoder().encode("0123456789")),
      profile: null,
      limits: { maxFileBytes: 3 },
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(
      events.some((event) => event.type === "error" && event.code === "RESOURCE_LIMIT_EXCEEDED"),
    ).toBe(true);
  });

  it("kayıt sayısı sınırını uygular", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(2) },
        { type: "record", record: draft() },
        { type: "record", record: draft() },
      ]),
    );
    const parser = createParser({
      adapters: [
        fakeAdapter([
          { type: "unit-start", unit: unit(2) },
          { type: "record", record: draft() },
          { type: "record", record: draft() },
        ]),
      ],
    });
    const run = await parser.createRun({
      input: bytesInputSource("test.csv", new TextEncoder().encode("veri")),
      profile: null,
      limits: { maxRecords: 1 },
    });
    const limited: ParserEvent[] = [];
    for await (const event of run.events()) limited.push(event);
    expect(
      limited.some((event) => event.type === "error" && event.code === "RESOURCE_LIMIT_EXCEEDED"),
    ).toBe(true);
    expect(events.some((event) => event.type === "complete")).toBe(true);
  });

  it("uzantı uyuşmazlığını uyarı olarak bildirir", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(1) },
        { type: "record", record: draft() },
      ]),
      "test.xlsx",
    );
    expect(
      events.some((event) => event.type === "warning" && event.code === "EXTENSION_MISMATCH"),
    ).toBe(true);
  });

  it("şüpheli dosya adını uyarı olarak bildirir ve ham adı korur", async () => {
    const fileName = "../kotu\nadi.csv";
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(1) },
        { type: "record", record: draft() },
      ]),
      fileName,
    );
    const complete = events.find((event) => event.type === "complete");
    expect(
      events.some((event) => event.type === "warning" && event.code === "SUSPICIOUS_FILE_NAME"),
    ).toBe(true);
    if (complete?.type !== "complete") throw new Error("complete yok");
    expect(complete.manifest.kaynak_dosya.dosya_adi).toBe(fileName);
  });

  it("MIME uyuşmazlığını uyarı olarak bildirir", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(1) },
        { type: "record", record: draft() },
      ]),
      "test.csv",
      "application/pdf",
    );
    expect(events.some((event) => event.type === "warning" && event.code === "MIME_MISMATCH")).toBe(
      true,
    );
  });

  it("adaptör uyarısını manifeste taşır", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(1) },
        {
          type: "warning",
          warning: { unitName: "test.csv", location: "satır 2", code: "TIMEZONE_ASSUMED" },
        },
        { type: "record", record: draft() },
      ]),
    );
    const complete = events.find((event) => event.type === "complete");
    expect(complete?.type).toBe("complete");
    if (complete?.type === "complete") {
      expect(complete.manifest.uyari_kodlari).toContain("TIMEZONE_ASSUMED");
    }
  });

  it("atlama sınıflarını muhasebeleştirir", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(2) },
        {
          type: "skip",
          skip: {
            unitName: "test.csv",
            location: "satır 1",
            category: "header",
            reasonCode: "HEADER",
          },
        },
        { type: "record", record: draft() },
      ]),
    );
    const complete = events.find((event) => event.type === "complete");
    if (complete?.type !== "complete") throw new Error("complete yok");
    expect(complete.manifest.kaynak_birimleri[0]?.baslik_satiri_sayisi).toBe(1);
    expect(complete.manifest.kaynak_birimleri[0]?.kabul_edilen_kayit_sayisi).toBe(1);
    expect(complete.manifest.ozet.sayim_mutabakati).toBe("karsilastirilamiyor");
  });

  it("adaptör hatasını fatal hata olarak bildirir", async () => {
    const events = await collect(fakeAdapter([], { fail: new ParserError("FILE_CORRUPT") }));
    expect(events.some((event) => event.type === "error" && event.code === "FILE_CORRUPT")).toBe(
      true,
    );
    expect(events.some((event) => event.type === "complete")).toBe(false);
  });

  it("fatal hatada kaynak muhasebesi taşıyan kısmi manifest üretir", async () => {
    const adapter: ParserAdapter = {
      ...fakeAdapter([]),
      async *parse() {
        yield { type: "unit-start", unit: unit(3) };
        throw new ParserError("FILE_CORRUPT");
      },
    };
    const events = await collect(adapter);
    const manifestEvent = events.find((event) => event.type === "manifest");
    expect(manifestEvent?.type).toBe("manifest");
    if (manifestEvent?.type !== "manifest") throw new Error("manifest olayı yok");
    expect(manifestEvent.manifest.hatalar.some((error) => error.kod === "FILE_CORRUPT")).toBe(true);
    expect(manifestEvent.manifest.kaynak_birimleri).toHaveLength(1);
    expect(manifestEvent.manifest.kaynak_birimleri[0]?.ham_satir_sayisi).toBe(3);
    expect(events.some((event) => event.type === "complete")).toBe(false);
  });

  it("iptal edilen işte kısmi manifest üretir", async () => {
    const controller = new AbortController();
    const parser = createParser({
      adapters: [
        fakeAdapter([
          { type: "unit-start", unit: unit(2) },
          { type: "record", record: draft() },
        ]),
      ],
    });
    const run = await parser.createRun({
      input: bytesInputSource("test.csv", new TextEncoder().encode("veri")),
      profile: null,
      signal: controller.signal,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) {
      events.push(event);
      if (event.type === "record") controller.abort();
    }
    const manifestEvent = events.find((event) => event.type === "manifest");
    expect(manifestEvent?.type).toBe("manifest");
    expect(events.some((event) => event.type === "error" && event.code === "CANCELLED")).toBe(true);
    expect(events.some((event) => event.type === "complete")).toBe(false);
  });

  it("geçersiz kayıt üretimini reddeder", async () => {
    const invalid = draft({
      rawData: {
        extractedLine: null,
        cells: [
          {
            index: 1.5,
            address: null,
            rawValue: "x",
            valueType: "text",
            formula: null,
            cachedValue: null,
            numberFormat: null,
          },
        ],
      },
    });
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(1) },
        { type: "record", record: invalid },
      ]),
    );
    expect(events.some((event) => event.type === "error" && event.code === "INVALID_RECORD")).toBe(
      true,
    );
  });

  it("iş süresi sınırını uygular", async () => {
    let tick = 0;
    const parser = createParser({
      adapters: [
        fakeAdapter([
          { type: "unit-start", unit: unit(1) },
          { type: "record", record: draft() },
        ]),
      ],
    });
    const run = await parser.createRun({
      input: bytesInputSource("test.csv", new TextEncoder().encode("veri")),
      profile: null,
      limits: { maxJobDurationMs: 0 },
      now: () => new Date(2026, 1, 1, 0, 0, tick++),
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(
      events.some((event) => event.type === "error" && event.code === "RESOURCE_LIMIT_EXCEEDED"),
    ).toBe(true);
  });

  it("iş sırasında iptali tamamlanmış saymaz", async () => {
    const controller = new AbortController();
    const parser = createParser({
      adapters: [
        fakeAdapter([
          { type: "unit-start", unit: unit(2) },
          { type: "record", record: draft() },
        ]),
      ],
    });
    const run = await parser.createRun({
      input: bytesInputSource("test.csv", new TextEncoder().encode("veri")),
      profile: null,
      signal: controller.signal,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) {
      events.push(event);
      if (event.type === "record") controller.abort();
    }
    expect(events.some((event) => event.type === "error" && event.code === "CANCELLED")).toBe(true);
    expect(events.some((event) => event.type === "complete")).toBe(false);
  });

  it("başlangıçta iptal edilmiş işi tamamlanmış saymaz", async () => {
    const controller = new AbortController();
    controller.abort();
    const parser = createParser({ adapters: [fakeAdapter([])] });
    const run = await parser.createRun({
      input: bytesInputSource("test.csv", new Uint8Array([1])),
      profile: null,
      signal: controller.signal,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(events.some((event) => event.type === "error" && event.code === "CANCELLED")).toBe(true);
    expect(events.some((event) => event.type === "complete")).toBe(false);
  });

  it("okuma hatasını FILE_CORRUPT olarak bildirir", async () => {
    const parser = createParser({ adapters: [fakeAdapter([])] });
    const run = await parser.createRun({
      input: {
        fileName: "test.csv",
        size: 1,
        read: async () => {
          throw new Error("okunamadı");
        },
      },
      profile: null,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(events.some((event) => event.type === "error" && event.code === "FILE_CORRUPT")).toBe(
      true,
    );
  });

  it("okunan bayt boyutu sınırını uygular", async () => {
    const parser = createParser({ adapters: [fakeAdapter([])] });
    const run = await parser.createRun({
      input: {
        fileName: "test.csv",
        size: 1,
        read: async () => new Uint8Array(10),
      },
      profile: null,
      limits: { maxFileBytes: 3 },
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(
      events.some((event) => event.type === "error" && event.code === "RESOURCE_LIMIT_EXCEEDED"),
    ).toBe(true);
  });

  it("probe hatasını yutar ve desteklenmeyen biçim bildirir", async () => {
    const adapter = {
      ...fakeAdapter([]),
      async probe() {
        throw new Error("probe hatası");
      },
    };
    const events = await collect(adapter);
    expect(
      events.some((event) => event.type === "error" && event.code === "UNSUPPORTED_FORMAT"),
    ).toBe(true);
  });

  it("adaptörün bildirmediği biçimi reddeder", async () => {
    const adapter = {
      ...fakeAdapter([], { format: "pdf" as FileFormat }),
      supportedFormats: ["csv"] as FileFormat[],
    };
    const events = await collect(adapter);
    expect(
      events.some((event) => event.type === "error" && event.code === "UNSUPPORTED_FORMAT"),
    ).toBe(true);
  });

  it("birim muhasebesi uyuşmazlığını fatal olmayan hata olarak bildirir", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(2) },
        { type: "record", record: draft() },
      ]),
    );
    const complete = events.find((event) => event.type === "complete");
    expect(
      events.some((event) => event.type === "error" && event.code === "ACCOUNTING_MISMATCH"),
    ).toBe(true);
    expect(complete?.type).toBe("complete");
  });

  it("unit-start olmadan kayıt üretimini hata olarak bildirir", async () => {
    const events = await collect(fakeAdapter([{ type: "record", record: draft() }]));
    expect(events.some((event) => event.type === "error" && event.code === "PARSE_ERROR")).toBe(
      true,
    );
  });

  it("unit-start olmadan atlama bildirimini hata olarak bildirir", async () => {
    const events = await collect(
      fakeAdapter([
        {
          type: "skip",
          skip: {
            unitName: "test.csv",
            location: "satır 1",
            category: "header",
            reasonCode: "HEADER",
          },
        },
      ]),
    );
    expect(events.some((event) => event.type === "error" && event.code === "PARSE_ERROR")).toBe(
      true,
    );
  });

  it("kaynak ve ortam bilgisini manifeste taşır", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "source-info", encrypted: true, encryptionMethod: "test" },
        {
          type: "environment",
          environment: { ocr_motoru: "test", ocr_dilleri: ["tur"] },
        },
        { type: "unit-start", unit: unit(1) },
        { type: "record", record: draft() },
      ]),
    );
    const complete = events.find((event) => event.type === "complete");
    if (complete?.type !== "complete") throw new Error("complete yok");
    expect(complete.manifest.kaynak_dosya.sifreli).toBe(true);
    expect(complete.manifest.kaynak_dosya.sifreleme_yontemi).toBe("test");
    expect(complete.manifest.calisma_ortami.ocr_motoru).toBe("test");
  });

  it("AbortError hatasını CANCELLED olarak bildirir", async () => {
    const adapter = {
      ...fakeAdapter([]),
      async *parse() {
        const error = new Error("iptal");
        error.name = "AbortError";
        throw error;
      },
    };
    const events = await collect(adapter);
    expect(events.some((event) => event.type === "error" && event.code === "CANCELLED")).toBe(true);
    expect(events.some((event) => event.type === "complete")).toBe(false);
  });

  it("fatal olmayan ParserError sonrasında manifest üretir", async () => {
    const adapter = {
      ...fakeAdapter([]),
      async *parse() {
        throw new ParserError("FILE_CORRUPT", { fatal: false });
      },
    };
    const events = await collect(adapter);
    expect(events.some((event) => event.type === "error" && event.code === "FILE_CORRUPT")).toBe(
      true,
    );
    expect(events.some((event) => event.type === "complete")).toBe(true);
  });
});

describe("tekrar adayı", () => {
  it("aynı kaydı silmeden işaretler ve ayrı sayar", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(2) },
        { type: "record", record: draft() },
        {
          type: "record",
          record: draft({
            source: { logicalRecordNumber: 3, physicalLineStart: 3, physicalLineEnd: 3 },
          }),
        },
      ]),
    );
    const records = events.flatMap((event) => (event.type === "record" ? [event.record] : []));
    expect(records).toHaveLength(2);
    expect(records[0]?.quality.warningCodes).not.toContain("DUPLICATE_ROW");
    expect(records[1]?.quality.warningCodes).toContain("DUPLICATE_ROW");
    expect(records[1]?.quality.status).toBe("accepted");
    const complete = events.find((event) => event.type === "complete");
    expect(complete?.type).toBe("complete");
    if (complete?.type === "complete") {
      expect(complete.manifest.ozet.yinelenen_aday_sayisi).toBe(1);
      expect(complete.manifest.ozet.bilgi_sayisi).toBe(1);
      expect(complete.manifest.ozet.engelleyici_uyari_sayisi).toBe(0);
    }
  });

  it("farklı süre veya hedefi tekrar saymaz", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(2) },
        { type: "record", record: draft() },
        {
          type: "record",
          record: draft({
            source: { logicalRecordNumber: 3, physicalLineStart: 3, physicalLineEnd: 3 },
            duration: { raw: "00:00:11", seconds: 11 },
          }),
        },
      ]),
    );
    const records = events.flatMap((event) => (event.type === "record" ? [event.record] : []));
    expect(records[1]?.quality.warningCodes).not.toContain("DUPLICATE_ROW");
  });
});

describe("Sürüm bildirimi", () => {
  it("PARSER_VERSION paket sürümüyle aynıdır", () => {
    const manifest = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as { version: string };
    expect(PARSER_VERSION).toBe(manifest.version);
  });
});

describe("tekrar/benzerlik olayı", () => {
  it("birebir tekrar ve aynı zaman farklı taraf çiftlerini bildirir", async () => {
    const events = await collect(
      fakeAdapter([
        { type: "unit-start", unit: unit(4) },
        { type: "record", record: draft({ source: { logicalRecordNumber: 2 } }) },
        { type: "record", record: draft({ source: { logicalRecordNumber: 3 } }) },
        {
          type: "record",
          record: draft({
            source: { logicalRecordNumber: 4 },
            parties: {
              rawCaller: "0555 111 22 33",
              rawCallee: "0555 444 55 66",
              callerE164: "+905551112233",
              calleeE164: "+905554445566",
            },
          }),
        },
        {
          type: "record",
          record: draft({
            source: { logicalRecordNumber: 5 },
            parties: {
              rawCaller: "0555 111 22 33",
              rawCallee: "0555 777 88 99",
              callerE164: "+905551112233",
              calleeE164: "+905557778899",
            },
          }),
        },
      ]),
    );

    const similarity = events.find((event) => event.type === "similarity");
    expect(similarity).toBeDefined();
    if (similarity?.type !== "similarity") throw new Error("benzerlik olayı yok");
    const codes = similarity.groups.map((group) => group.kod);
    expect(codes.filter((code) => code === "DUPLICATE_ROW")).toHaveLength(1);
    expect(codes.filter((code) => code === "SAME_TIME_DIFFERENT_PARTY").length).toBeGreaterThan(0);

    const complete = events.find((event) => event.type === "complete");
    if (complete?.type !== "complete") throw new Error("complete olayı yok");
    expect(complete.manifest.ozet.tekrar_grubu_sayisi).toBe(similarity.groups.length);
    expect(complete.manifest.uyari_kodlari).toEqual(
      expect.arrayContaining(["DUPLICATE_ROW", "SAME_TIME_DIFFERENT_PARTY"]),
    );
    // Benzerlik kodları engelleyici değildir: kayıtlar incelemeye alınmaz.
    expect(complete.manifest.ozet.inceleme_gerektiren_kayit_sayisi).toBe(0);
  });
});
