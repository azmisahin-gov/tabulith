import { describe, expect, it } from "vitest";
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

async function collect(adapter: ParserAdapter, fileName = "test.csv"): Promise<ParserEvent[]> {
  const parser = createParser({ adapters: [adapter] });
  const run = await parser.createRun({
    input: bytesInputSource(fileName, new TextEncoder().encode("veri")),
    profile: null,
    now: () => new Date("2026-02-01T00:00:00.000Z"),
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
});
