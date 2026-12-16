import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  Uint8ArrayReader,
  Uint8ArrayWriter,
  ZipWriter,
  type ZipWriterAddDataOptions,
} from "@zip.js/zip.js";
import {
  ParserError,
  bytesInputSource,
  createParser,
  type ParserAdapter,
  type ParserEvent,
  type ProcessingLimits,
  type ProfileResolver,
} from "@tabulith/parser-core";
import { createFormatProfileResolver } from "@tabulith/parser-core";
import { testProfile } from "@tabulith/test-profile";
import { toExportRecord, type ExportRecord, type Manifest } from "@tabulith/record-schema";
import { createZipAdapter, zipAdapter } from "./adapter.js";

interface Member {
  name: string;
  bytes: Uint8Array;
  options?: ZipWriterAddDataOptions;
}

function csvFixture(): Uint8Array {
  return new Uint8Array(
    readFileSync(new URL("../../../fixtures/golden/csv/temel.csv", import.meta.url)),
  );
}

function xlsxFixture(): Uint8Array {
  return new Uint8Array(
    readFileSync(new URL("../../../fixtures/golden/xlsx/temel.xlsx", import.meta.url)),
  );
}

function pdfFixture(): Uint8Array {
  return new Uint8Array(
    readFileSync(new URL("../../../fixtures/golden/pdf/temel.pdf", import.meta.url)),
  );
}

async function makeZip(members: readonly Member[]): Promise<Uint8Array> {
  const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
  for (const member of members) {
    await writer.add(member.name, new Uint8ArrayReader(member.bytes), member.options ?? {});
  }
  return writer.close();
}

interface RunResult {
  records: ExportRecord[];
  manifest: Manifest | null;
  events: ParserEvent[];
}

async function runZip(
  bytes: Uint8Array,
  options: {
    fileName?: string;
    password?: string;
    limits?: Partial<ProcessingLimits>;
    profileResolver?: ProfileResolver;
  } = {},
): Promise<RunResult> {
  const parser = createParser({ adapters: [zipAdapter] });
  const run = await parser.createRun({
    input: bytesInputSource(options.fileName ?? "arsiv.zip", bytes),
    profile: testProfile,
    now: () => new Date("2026-02-01T00:00:00.000Z"),
    jobId: "00000000-0000-4000-8000-000000000000",
    ...(options.password !== undefined ? { password: options.password } : {}),
    ...(options.limits !== undefined ? { limits: options.limits } : {}),
    ...(options.profileResolver !== undefined ? { profileResolver: options.profileResolver } : {}),
  });
  const records: ExportRecord[] = [];
  const events: ParserEvent[] = [];
  let manifest: Manifest | null = null;
  for await (const event of run.events()) {
    events.push(event);
    if (event.type === "record") records.push(toExportRecord(event.record));
    if (event.type === "complete") manifest = event.manifest;
  }
  return { records, manifest, events };
}

describe("ZIP adaptörü", () => {
  it("karışık operatörlü arşivde üye bazında profil çözer", async () => {
    const archive = await makeZip([
      { name: "operator-a.csv", bytes: csvFixture() },
      { name: "operator-b.xlsx", bytes: xlsxFixture() },
    ]);
    const profileA = { ...testProfile, id: "profil-a", testedFormats: ["csv"] as const };
    const profileB = { ...testProfile, id: "profil-b", testedFormats: ["xlsx"] as const };
    const resolver = createFormatProfileResolver([profileA, profileB]);
    const { manifest, records } = await runZip(archive, { profileResolver: resolver });

    expect(records.length).toBeGreaterThan(0);
    expect(manifest?.profil_karmasik).toBe(true);
    expect(manifest?.kullanilan_profiller.map((use) => use.profil_kimligi).sort()).toEqual([
      "profil-a",
      "profil-b",
    ]);
    expect(manifest?.kaynak_birimleri.map((unit) => unit.profil_kimligi).sort()).toEqual([
      "profil-a",
      "profil-b",
    ]);
  });

  it("tek profilli arşivde karışık profil bildirmez", async () => {
    const archive = await makeZip([{ name: "kayitlar/temel.csv", bytes: csvFixture() }]);
    const { manifest } = await runZip(archive);
    expect(manifest?.profil_karmasik).toBe(false);
    expect(manifest?.kullanilan_profiller).toHaveLength(1);
  });

  it("CSV üyesini kaynak konumu ve muhasebe ile işler", async () => {
    const archive = await makeZip([{ name: "kayitlar/temel.csv", bytes: csvFixture() }]);
    const { records, manifest } = await runZip(archive);

    expect(records).toHaveLength(2);
    const first = records[0];
    expect(first?.kaynak.dosya_bicimi).toBe("zip");
    expect(first?.kaynak.kapsayici_bicim).toBe("zip");
    expect(first?.kaynak.arsiv_uyesi_adi).toBe("kayitlar/temel.csv");
    expect(first?.kaynak.arsiv_uyesi_bicimi).toBe("csv");
    expect(first?.kaynak.arsiv_uyesi_sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(manifest?.kaynak_dosya.dosya_bicimi).toBe("zip");
    expect(manifest?.kaynak_birimleri[0]?.birim_turu).toBe("arsiv_uyesi");
    expect(manifest?.ozet.sayim_mutabakati).not.toBe("farkli");
  });

  it("yol kaçışı içeren üyeyi işlemez", async () => {
    const archive = await makeZip([{ name: "../kacis.csv", bytes: csvFixture() }]);
    const { records, events, manifest } = await runZip(archive);
    expect(records).toHaveLength(0);
    expect(
      events.some((event) => event.type === "warning" && event.code === "ARCHIVE_UNSAFE_PATH"),
    ).toBe(true);
    expect(manifest?.kaynak_birimleri[0]?.ham_satir_sayisi).toBe(0);
    expect(manifest?.ozet.sayim_mutabakati).not.toBe("farkli");
  });

  it("desteklenmeyen üyeyi sessizce atlamaz", async () => {
    const archive = await makeZip([
      { name: "bilinmeyen.bin", bytes: new Uint8Array([0, 1, 2, 3, 0, 255]) },
    ]);
    const { records, events } = await runZip(archive);
    expect(records).toHaveLength(0);
    expect(
      events.some(
        (event) => event.type === "warning" && event.code === "ARCHIVE_MEMBER_UNSUPPORTED",
      ),
    ).toBe(true);
  });

  it("AES şifreli arşivi doğru parola ile açar", async () => {
    const archive = await makeZip([
      { name: "temel.csv", bytes: csvFixture(), options: { password: "gizli-parola" } },
    ]);
    const { records } = await runZip(archive, { password: "gizli-parola" });
    expect(records).toHaveLength(2);
  });

  it("ZipCrypto şifreli arşivi doğru parola ile açar", async () => {
    const archive = await makeZip([
      {
        name: "temel.csv",
        bytes: csvFixture(),
        options: { password: "gizli-parola", zipCrypto: true },
      },
    ]);
    const { records } = await runZip(archive, { password: "gizli-parola" });
    expect(records).toHaveLength(2);
  });

  it("parola yoksa açık hata üretir", async () => {
    const archive = await makeZip([
      { name: "temel.csv", bytes: csvFixture(), options: { password: "gizli-parola" } },
    ]);
    const { events } = await runZip(archive);
    expect(
      events.some((event) => event.type === "error" && event.code === "PASSWORD_REQUIRED"),
    ).toBe(true);
  });

  it("yanlış parolayı parola kırma denemeden reddeder", async () => {
    const archive = await makeZip([
      { name: "temel.csv", bytes: csvFixture(), options: { password: "gizli-parola" } },
    ]);
    const { events } = await runZip(archive, { password: "yanlis" });
    expect(events.some((event) => event.type === "error" && event.code === "WRONG_PASSWORD")).toBe(
      true,
    );
  });

  it("üye sayısı sınırını uygular", async () => {
    const archive = await makeZip([
      { name: "a.csv", bytes: csvFixture() },
      { name: "b.csv", bytes: csvFixture() },
    ]);
    const { events } = await runZip(archive, { limits: { maxArchiveMembers: 1 } });
    expect(
      events.some((event) => event.type === "error" && event.code === "RESOURCE_LIMIT_EXCEEDED"),
    ).toBe(true);
  });

  it("iç içe arşivi sınır içinde açar", async () => {
    const inner = await makeZip([{ name: "temel.csv", bytes: csvFixture() }]);
    const outer = await makeZip([{ name: "ic.zip", bytes: inner }]);
    const { records } = await runZip(outer);
    expect(records).toHaveLength(2);
    expect(records[0]?.kaynak.arsiv_uyesi_adi).toBe("ic.zip!/temel.csv");
  });

  it("iç içe arşiv derinlik sınırında açık uyarı verir", async () => {
    const inner = await makeZip([{ name: "temel.csv", bytes: csvFixture() }]);
    const outer = await makeZip([{ name: "ic.zip", bytes: inner }]);
    const { records, events } = await runZip(outer, { limits: { maxArchiveDepth: 0 } });
    expect(records).toHaveLength(0);
    expect(
      events.some(
        (event) => event.type === "warning" && event.code === "ARCHIVE_NESTED_UNSUPPORTED",
      ),
    ).toBe(true);
  });

  it("sıkıştırılmamış XLSX üyesini ZIP olarak işler", async () => {
    const archive = await makeZip([
      { name: "temel.xlsx", bytes: xlsxFixture(), options: { level: 0 } },
    ]);
    const { records, manifest } = await runZip(archive);
    expect(records).toHaveLength(2);
    expect(records[0]?.kaynak.arsiv_uyesi_bicimi).toBe("xlsx");
    expect(records[0]?.kaynak.arsiv_uyesi_adi).toBe("temel.xlsx");
    expect(manifest?.kaynak_dosya.dosya_bicimi).toBe("zip");
  });

  it("sıkıştırılmamış PDF üyesini ZIP olarak işler", async () => {
    const archive = await makeZip([
      { name: "temel.pdf", bytes: pdfFixture(), options: { level: 0 } },
    ]);
    const { records } = await runZip(archive);
    expect(records).toHaveLength(2);
    expect(records[0]?.kaynak.arsiv_uyesi_bicimi).toBe("pdf");
  });

  it("üye boyutu sınırını uygular", async () => {
    const archive = await makeZip([{ name: "temel.csv", bytes: csvFixture() }]);
    const { records, events } = await runZip(archive, { limits: { maxArchiveMemberBytes: 1 } });
    expect(records).toHaveLength(0);
    expect(
      events.some((event) => event.type === "warning" && event.code === "ARCHIVE_MEMBER_SKIPPED"),
    ).toBe(true);
  });

  it("arşiv toplam boyut sınırını uygular", async () => {
    const archive = await makeZip([
      { name: "a.csv", bytes: csvFixture() },
      { name: "b.csv", bytes: csvFixture() },
    ]);
    const { events } = await runZip(archive, { limits: { maxArchiveTotalBytes: 1 } });
    expect(
      events.some((event) => event.type === "error" && event.code === "RESOURCE_LIMIT_EXCEEDED"),
    ).toBe(true);
  });

  it("sıkıştırma oranı sınırını uygular", async () => {
    const repetitive = new TextEncoder().encode(`${"a".repeat(2000)}\n`.repeat(10));
    const archive = await makeZip([{ name: "a.csv", bytes: repetitive, options: { level: 9 } }]);
    const { records, events } = await runZip(archive, { limits: { maxCompressionRatio: 1 } });
    expect(records).toHaveLength(0);
    expect(
      events.some((event) => event.type === "warning" && event.code === "ARCHIVE_MEMBER_SKIPPED"),
    ).toBe(true);
  });

  it("ayrıştırılamayan üyeyi sessizce atlamaz", async () => {
    const archive = await makeZip([
      { name: "bozuk.csv", bytes: new TextEncoder().encode("bozuk") },
    ]);
    const { records, events } = await runZip(archive);
    expect(records).toHaveLength(0);
    expect(
      events.some(
        (event) => event.type === "warning" && event.code === "ARCHIVE_MEMBER_PARSE_ERROR",
      ),
    ).toBe(true);
  });
});

interface PreviewOptions {
  profile?: typeof testProfile | null;
  limits?: Partial<ProcessingLimits>;
  password?: string;
  maxUnits?: number;
  signal?: AbortSignal;
  adapters?: readonly ParserAdapter[];
}

async function previewZip(bytes: Uint8Array, options: PreviewOptions = {}) {
  const parser = createParser({ adapters: options.adapters ?? [zipAdapter] });
  return parser.preview({
    input: bytesInputSource("arsiv.zip", bytes),
    profile: options.profile === undefined ? testProfile : options.profile,
    ...(options.limits !== undefined ? { limits: options.limits } : {}),
    ...(options.password !== undefined ? { password: options.password } : {}),
    ...(options.maxUnits !== undefined ? { maxUnits: options.maxUnits } : {}),
    ...(options.signal !== undefined ? { signal: options.signal } : {}),
  });
}

describe("ZIP başlık önizlemesi", () => {
  it("CSV üyesinin başlık hücrelerini arşiv üyesi birimi olarak döndürür", async () => {
    const archive = await makeZip([{ name: "kayitlar/temel.csv", bytes: csvFixture() }]);
    const result = await previewZip(archive);
    const unit = result.units[0];
    expect(unit?.kind).toBe("archive_member");
    expect(unit?.name).toBe("kayitlar/temel.csv");
    expect(unit?.headers).toContain("Arayan");
    expect(unit?.matchedFields).toContain("caller");
    expect(result.warningCodes).not.toContain("HEADER_NOT_FOUND");
  });

  it("çalışma sayfası üyesinde birim adını üye ve sayfa adıyla birleştirir", async () => {
    const archive = await makeZip([{ name: "kitap.xlsx", bytes: xlsxFixture() }]);
    const result = await previewZip(archive);
    expect(result.units.length).toBeGreaterThan(0);
    expect(result.units[0]?.kind).toBe("archive_member");
    expect(result.units[0]?.name).toMatch(/^kitap\.xlsx \/ /);
  });

  it("yol kaçışı içeren üyeyi önizlemede işlemez", async () => {
    const archive = await makeZip([{ name: "../kacis.csv", bytes: csvFixture() }]);
    const result = await previewZip(archive);
    expect(result.units).toHaveLength(0);
    expect(result.warningCodes).toContain("ARCHIVE_UNSAFE_PATH");
  });

  it("desteklenmeyen üyeyi önizlemede raporlar", async () => {
    const archive = await makeZip([
      { name: "bilinmeyen.bin", bytes: new Uint8Array([0, 1, 2, 3, 0, 255]) },
    ]);
    const result = await previewZip(archive);
    expect(result.units).toHaveLength(0);
    expect(result.warningCodes).toContain("ARCHIVE_MEMBER_UNSUPPORTED");
  });

  it("iç içe arşiv üyesini önizler", async () => {
    const inner = await makeZip([{ name: "temel.csv", bytes: csvFixture() }]);
    const outer = await makeZip([{ name: "ic.zip", bytes: inner }]);
    const result = await previewZip(outer);
    expect(result.units[0]?.kind).toBe("archive_member");
    expect(result.units[0]?.name).toBe("ic.zip!/temel.csv");
    expect(result.units[0]?.headers).toContain("Arayan");
  });

  it("iç içe arşiv derinlik sınırını uygular", async () => {
    const inner = await makeZip([{ name: "temel.csv", bytes: csvFixture() }]);
    const outer = await makeZip([{ name: "ic.zip", bytes: inner }]);
    const result = await previewZip(outer, { limits: { maxArchiveDepth: 0 } });
    expect(result.units).toHaveLength(0);
    expect(result.warningCodes).toContain("ARCHIVE_NESTED_UNSUPPORTED");
  });

  it("birim sayısı sınırını uygular", async () => {
    const archive = await makeZip([
      { name: "a.csv", bytes: csvFixture() },
      { name: "b.csv", bytes: csvFixture() },
    ]);
    const result = await previewZip(archive, { maxUnits: 1 });
    expect(result.units).toHaveLength(1);
  });

  it("üye sayısı sınırını uygular", async () => {
    const archive = await makeZip([
      { name: "a.csv", bytes: csvFixture() },
      { name: "b.csv", bytes: csvFixture() },
    ]);
    await expect(previewZip(archive, { limits: { maxArchiveMembers: 1 } })).rejects.toThrow(
      /sınır/i,
    );
  });

  it("üye boyutu sınırını uygular", async () => {
    const archive = await makeZip([{ name: "a.csv", bytes: csvFixture() }]);
    const result = await previewZip(archive, { limits: { maxArchiveMemberBytes: 10 } });
    expect(result.warningCodes).toContain("ARCHIVE_MEMBER_SKIPPED");
  });

  it("sıkıştırma oranı sınırını uygular", async () => {
    const archive = await makeZip([{ name: "a.csv", bytes: csvFixture() }]);
    const result = await previewZip(archive, { limits: { maxCompressionRatio: 1 } });
    expect(result.warningCodes).toContain("ARCHIVE_MEMBER_SKIPPED");
  });

  it("açılmış toplam boyut sınırını uygular", async () => {
    const archive = await makeZip([{ name: "a.csv", bytes: csvFixture() }]);
    await expect(previewZip(archive, { limits: { maxArchiveTotalBytes: 1 } })).rejects.toThrow(
      /sınır/i,
    );
  });

  it("şifreli arşivde eksik parolayı reddeder", async () => {
    const archive = await makeZip([
      { name: "temel.csv", bytes: csvFixture(), options: { password: "gizli-parola" } },
    ]);
    await expect(previewZip(archive)).rejects.toThrow(/parola/i);
  });

  it("profil yoksa önizlemeyi reddeder", async () => {
    const archive = await makeZip([{ name: "a.csv", bytes: csvFixture() }]);
    await expect(previewZip(archive, { profile: null })).rejects.toThrow(/profil/i);
  });

  it("iptal edilmiş sinyalde önizlemeyi reddeder", async () => {
    const archive = await makeZip([{ name: "a.csv", bytes: csvFixture() }]);
    const controller = new AbortController();
    controller.abort();
    await expect(previewZip(archive, { signal: controller.signal })).rejects.toThrow(/iptal/i);
  });

  it("iç adaptör önizleme desteklemiyorsa raporlar", async () => {
    const noPreviewAdapter: ParserAdapter = {
      id: "no-preview",
      version: "1.0.0",
      supportedFormats: ["csv"],
      capabilities: {
        password: false,
        ocr: false,
        streaming: true,
        worker: true,
        formats: ["csv"],
      },
      probe: async () => ({ score: 90, format: "csv", reasonCodes: ["TEST"] }),
      async *parse() {},
    };
    const archive = await makeZip([{ name: "a.csv", bytes: csvFixture() }]);
    const result = await previewZip(archive, {
      adapters: [createZipAdapter({ innerAdapters: [noPreviewAdapter] })],
    });
    expect(result.warningCodes).toContain("PREVIEW_UNSUPPORTED");
  });

  it("iç adaptör hatasını üye ayrıştırma hatası olarak raporlar", async () => {
    const throwingAdapter: ParserAdapter = {
      id: "throwing",
      version: "1.0.0",
      supportedFormats: ["csv"],
      capabilities: {
        password: false,
        ocr: false,
        streaming: true,
        worker: true,
        formats: ["csv"],
      },
      probe: async () => ({ score: 90, format: "csv", reasonCodes: ["TEST"] }),
      async *parse() {},
      preview: async () => {
        throw new ParserError("PARSE_ERROR");
      },
    };
    const archive = await makeZip([{ name: "a.csv", bytes: csvFixture() }]);
    const result = await previewZip(archive, {
      adapters: [createZipAdapter({ innerAdapters: [throwingAdapter] })],
    });
    expect(result.warningCodes).toContain("ARCHIVE_MEMBER_PARSE_ERROR");
  });

  it("iç adaptörün ölümcül hatasını yukarı taşır", async () => {
    const fatalAdapter: ParserAdapter = {
      id: "fatal",
      version: "1.0.0",
      supportedFormats: ["csv"],
      capabilities: {
        password: false,
        ocr: false,
        streaming: true,
        worker: true,
        formats: ["csv"],
      },
      probe: async () => ({ score: 90, format: "csv", reasonCodes: ["TEST"] }),
      async *parse() {},
      preview: async () => {
        throw new ParserError("RESOURCE_LIMIT_EXCEEDED");
      },
    };
    const archive = await makeZip([{ name: "a.csv", bytes: csvFixture() }]);
    await expect(
      previewZip(archive, { adapters: [createZipAdapter({ innerAdapters: [fatalAdapter] })] }),
    ).rejects.toThrow(/kaynak sınırı/i);
  });

  it("ilk üyeden sonra iptal edilen sinyali dikkate alır", async () => {
    const controller = new AbortController();
    const abortingAdapter: ParserAdapter = {
      id: "aborting",
      version: "1.0.0",
      supportedFormats: ["csv"],
      capabilities: {
        password: false,
        ocr: false,
        streaming: true,
        worker: true,
        formats: ["csv"],
      },
      probe: async () => ({ score: 90, format: "csv", reasonCodes: ["TEST"] }),
      async *parse() {},
      preview: async () => {
        controller.abort();
        return { format: "csv", units: [], warningCodes: [] };
      },
    };
    const archive = await makeZip([
      { name: "a.csv", bytes: csvFixture() },
      { name: "b.csv", bytes: csvFixture() },
    ]);
    await expect(
      previewZip(archive, {
        adapters: [createZipAdapter({ innerAdapters: [abortingAdapter] })],
        signal: controller.signal,
      }),
    ).rejects.toThrow(/iptal/i);
  });
});
