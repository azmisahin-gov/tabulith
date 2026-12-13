import { describe, expect, it } from "vitest";
import { TextReader, Uint8ArrayWriter, ZipWriter } from "@zip.js/zip.js";
import { bytesInputSource, createParser, type ParserEvent } from "@tabulith/parser-core";
import { telecomTrProfile } from "@tabulith/profile-telecom-tr";
import { toExportRecord, type ExportRecord, type Manifest } from "@tabulith/record-schema";
import { validateRun } from "@tabulith/validation";
import { zipAdapter } from "./index.js";

const CSV = `Tarih;Saat;Arayan;Aranan;Yön;Tür;Süre
01.02.2026;10:00:00;0555 111 22 33;0555 444 55 66;MO;SES;00:01:05
01.02.2026;10:05:00;0555 777 88 99;0555 444 55 66;MT;SMS;00:00:00
`;

interface ZipEntryInput {
  name: string;
  content: string;
}

async function createZip(
  entries: readonly ZipEntryInput[],
  options: { password?: string; zipCrypto?: boolean } = {},
): Promise<Uint8Array> {
  const writer = new ZipWriter(new Uint8ArrayWriter());
  for (const entry of entries) {
    await writer.add(
      entry.name,
      new TextReader(entry.content),
      options.password
        ? {
            password: options.password,
            ...(options.zipCrypto ? { zipCrypto: true } : {}),
          }
        : {},
    );
  }
  return writer.close();
}

interface RunResult {
  events: ParserEvent[];
  records: ExportRecord[];
  manifest: Manifest | null;
}

async function runZip(
  bytes: Uint8Array,
  options: { password?: string; limits?: { maxArchiveMembers?: number } } = {},
): Promise<RunResult> {
  const parser = createParser({ adapters: [zipAdapter] });
  const run = await parser.createRun({
    input: bytesInputSource("arsiv.zip", bytes),
    profile: telecomTrProfile,
    now: () => new Date("2026-02-01T00:00:00.000Z"),
    jobId: "00000000-0000-4000-8000-000000000000",
    ...(options.password !== undefined ? { password: options.password } : {}),
    ...(options.limits !== undefined ? { limits: options.limits } : {}),
  });
  const events: ParserEvent[] = [];
  const records: ExportRecord[] = [];
  let manifest: Manifest | null = null;
  for await (const event of run.events()) {
    events.push(event);
    if (event.type === "record") records.push(toExportRecord(event.record));
    if (event.type === "complete") manifest = event.manifest;
  }
  return { events, records, manifest };
}

function errorCodes(events: readonly ParserEvent[]): string[] {
  return events.filter((event) => event.type === "error").map((event) => event.code);
}

describe("zipAdapter", () => {
  it("şifresiz ZIP içindeki CSV üyesini ayrıştırır", async () => {
    const bytes = await createZip([{ name: "temel.csv", content: CSV }]);
    const { records, manifest } = await runZip(bytes);
    expect(records).toHaveLength(2);
    expect(records[0]?.kaynak.kapsayici_bicim).toBe("zip");
    expect(records[0]?.kaynak.arsiv_uyesi_adi).toBe("temel.csv");
    expect(records[0]?.kaynak.arsiv_uyesi_bicimi).toBe("csv");
    expect(records[0]?.kaynak.arsiv_uyesi_sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(records[0]?.kaynak.dosya_bicimi).toBe("csv");
    expect(manifest?.kaynak_dosya.sifreli).toBe(false);
    if (!manifest) throw new Error("manifest yok");
    expect(validateRun(records, manifest).ok).toBe(true);
  });

  it("AES şifreli CSV üyesini parola ile açar", async () => {
    const bytes = await createZip([{ name: "temel.csv", content: CSV }], {
      password: "gizli-parola",
    });
    const { records, manifest } = await runZip(bytes, { password: "gizli-parola" });
    expect(records).toHaveLength(2);
    expect(manifest?.kaynak_dosya.sifreli).toBe(true);
    expect(manifest?.kaynak_dosya.sifreleme_yontemi).toBe("zip-aes");
  });

  it("ZipCrypto şifreli CSV üyesini parola ile açar", async () => {
    const bytes = await createZip([{ name: "temel.csv", content: CSV }], {
      password: "gizli-parola",
      zipCrypto: true,
    });
    const { records, manifest } = await runZip(bytes, { password: "gizli-parola" });
    expect(records).toHaveLength(2);
    expect(manifest?.kaynak_dosya.sifreleme_yontemi).toBe("zipcrypto");
  });

  it("parola yoksa açık hata üretir", async () => {
    const bytes = await createZip([{ name: "temel.csv", content: CSV }], {
      password: "gizli-parola",
    });
    const { events, manifest } = await runZip(bytes);
    expect(errorCodes(events)).toContain("PASSWORD_REQUIRED");
    expect(manifest).toBeNull();
  });

  it("yanlış parolayı parola kırma denemeden reddeder", async () => {
    const bytes = await createZip([{ name: "temel.csv", content: CSV }], {
      password: "dogru-parola",
    });
    const { events } = await runZip(bytes, { password: "yanlis-parola" });
    expect(errorCodes(events)).toContain("WRONG_PASSWORD");
  });

  it("yol kaçışı içeren üyeyi reddeder", async () => {
    const bytes = await createZip([{ name: "../kacis.csv", content: CSV }]);
    const { events } = await runZip(bytes);
    expect(errorCodes(events)).toContain("ARCHIVE_UNSAFE_PATH");
  });

  it("desteklenmeyen üyeyi atlar ve CSV üyesini işler", async () => {
    const bytes = await createZip([
      { name: "temel.csv", content: CSV },
      { name: "veri.xlsx", content: "sahte" },
    ]);
    const { events, records, manifest } = await runZip(bytes);
    expect(records).toHaveLength(2);
    expect(
      events.some(
        (event) => event.type === "warning" && event.code === "ARCHIVE_MEMBER_UNSUPPORTED",
      ),
    ).toBe(true);
    expect(manifest?.kaynak_birimleri).toHaveLength(2);
    expect(manifest?.kaynak_birimleri.some((unit) => unit.atlanan_satir_sayisi === 1)).toBe(true);
  });

  it("üye sayısı kotasını uygular", async () => {
    const bytes = await createZip([
      { name: "a.csv", content: CSV },
      { name: "b.csv", content: CSV },
    ]);
    const { events } = await runZip(bytes, { limits: { maxArchiveMembers: 1 } });
    expect(errorCodes(events)).toContain("RESOURCE_LIMIT_EXCEEDED");
  });
});
