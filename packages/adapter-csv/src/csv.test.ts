import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bytesInputSource, createParser, type ParserEvent } from "@tabulith/parser-core";
import {
  telecomTrProfile,
  turkcellTrHackathonProfile,
  turkcellTrProfile,
} from "@tabulith/profile-telecom-tr";
import { toExportRecord, type ExportRecord, type Manifest } from "@tabulith/record-schema";
import { validateRun } from "@tabulith/validation";
import { csvAdapter } from "./adapter.js";
import { decodeCsvBytes } from "./decoding.js";
import { detectDelimiter } from "./delimiter.js";
import { tokenizeCsv } from "./tokenizer.js";

function fixture(name: string): Uint8Array {
  return new Uint8Array(
    readFileSync(new URL(`../../../fixtures/golden/csv/${name}`, import.meta.url)),
  );
}

function expectedGolden(): { records: ExportRecord[]; manifest: Manifest } {
  return JSON.parse(
    readFileSync(
      new URL("../../../fixtures/golden/csv/temel.expected.json", import.meta.url),
      "utf8",
    ),
  ) as { records: ExportRecord[]; manifest: Manifest };
}

interface RunResult {
  records: ExportRecord[];
  manifest: Manifest;
  events: ParserEvent[];
}

async function runCsv(bytes: Uint8Array, fileName = "temel.csv"): Promise<RunResult> {
  const parser = createParser({ adapters: [csvAdapter] });
  const run = await parser.createRun({
    input: bytesInputSource(fileName, bytes),
    profile: telecomTrProfile,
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

describe("decodeCsvBytes", () => {
  it("UTF-8 BOM'u temizler", () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, 0x41, 0x3b, 0x42]);
    expect(decodeCsvBytes(bytes, ["utf-8"])).toEqual({
      text: "A;B",
      encoding: "utf-8",
      warningCodes: [],
    });
  });

  it("izin verilen Windows-1254 yedeğini uyarıyla kullanır", () => {
    // "Yön" ve "Süre" sözcüklerinin Windows-1254 baytları.
    const bytes = new Uint8Array([0x59, 0xf6, 0x6e, 0x3b, 0x53, 0xfc, 0x72, 0x65]);
    const result = decodeCsvBytes(bytes, ["utf-8", "windows-1254"]);
    expect(result.text).toBe("Yön;Süre");
    expect(result.warningCodes).toContain("ENCODING_FALLBACK");
  });

  it("izin verilmeyen kodlamayı sessizce çözmez", () => {
    const bytes = new Uint8Array([0xff, 0xfe, 0x00, 0x41]);
    expect(() => decodeCsvBytes(bytes, ["utf-8"])).toThrow(/kodlama/i);
  });
});

describe("detectDelimiter", () => {
  it("noktalı virgülü seçer", () => {
    expect(detectDelimiter("a;b;c\n1;2;3\n", null).delimiter).toBe(";");
  });

  it("benzer olasılıklı ayırıcıda karar vermez", () => {
    expect(() => detectDelimiter("a,b;c\nd,e;f\n", null)).toThrow(/ayırıcı/i);
  });
});

describe("tokenizeCsv", () => {
  it("tırnak içindeki ayırıcı, kaçışlı tırnak ve satır sonunu korur", () => {
    const result = tokenizeCsv('a;"b;c";"d""e"\n1;"iki\nsatır";3\n', ";");
    expect(result.records).toHaveLength(2);
    expect(result.records[0]?.fields).toEqual(["a", "b;c", 'd"e']);
    expect(result.records[1]?.fields).toEqual(["1", "iki\nsatır", "3"]);
    expect(result.records[1]?.startLine).toBe(2);
    expect(result.records[1]?.endLine).toBe(3);
  });

  it("boş satırı muhasebe için kaydeder", () => {
    const result = tokenizeCsv("a;b\n\n1;2\n", ";");
    expect(result.records).toHaveLength(3);
    expect(result.records[1]?.fields).toEqual([""]);
  });

  it("bozuk tırnak yapısını sessizce yutmaz", () => {
    const result = tokenizeCsv('a;"b\n1;2\n', ";");
    expect(result.warningCodes).toContain("QUOTE_REPAIRED");
  });
});

describe("CSV altın testi", () => {
  it("kayıtları, kaynak konumlarını ve sayım mutabakatını üretir", async () => {
    const { records, manifest } = await runCsv(fixture("temel.csv"));

    expect(records).toHaveLength(2);
    const first = records[0];
    expect(first?.kaynak.dosya_adi).toBe("temel.csv");
    expect(first?.kaynak.mantiksal_kayit_no).toBe(2);
    expect(first?.kaynak.fiziksel_satir_baslangici).toBe(2);
    expect(first?.kaynak.fiziksel_satir_bitisi).toBe(2);
    expect(first?.siniflandirma.kayit_turu).toBe("sesli");
    expect(first?.siniflandirma.yon).toBe("giden");
    expect(first?.taraflar.arayan_ham).toBe("0555 111 22 33");
    expect(first?.taraflar.arayan_e164).toBe("+905551112233");
    expect(first?.taraflar.aranan_e164).toBe("+905554445566");
    expect(first?.zaman.baslangic_ham).toBe("01.02.2026 10:00:00");
    expect(first?.zaman.baslangic_utc).toBe("2026-02-01T07:00:00.000Z");
    expect(first?.sure.saniye).toBe(65);
    expect(first?.kalite.uyari_kodlari).toContain("TIMEZONE_ASSUMED");
    expect(first?.ham_veri.hucreler).toHaveLength(7);
    expect(first?.ham_veri.hucreler?.[0]?.ham_deger).toBe("01.02.2026");

    expect(records[1]?.siniflandirma.kayit_turu).toBe("sms");
    expect(records[1]?.siniflandirma.yon).toBe("gelen");
    expect(records[1]?.sure.saniye).toBe(0);
    expect(records[1]?.sure.ham).toBe("00:00:00");

    const unit = manifest.kaynak_birimleri[0];
    expect(unit?.ham_satir_sayisi).toBe(5);
    expect(unit?.aday_satir_sayisi).toBe(2);
    expect(unit?.kabul_edilen_kayit_sayisi).toBe(0);
    expect(unit?.inceleme_gerektiren_kayit_sayisi).toBe(2);
    expect(unit?.baslik_satiri_sayisi).toBe(1);
    expect(unit?.bos_satir_sayisi).toBe(1);
    expect(unit?.altbilgi_ve_aciklama_satiri_sayisi).toBe(1);
    expect(unit?.atlanan_satir_sayisi).toBe(0);
    expect(manifest.ozet.aday_kayit_sayisi).toBe(2);
    expect(manifest.ozet.inceleme_gerektiren_kayit_sayisi).toBe(2);
    expect(manifest.ozet.atlanan_satir_sayisi).toBe(3);
    expect(manifest.ozet.sayim_mutabakati).toBe("karsilastirilamiyor");
    expect(manifest.uyari_kodlari).toContain("TIMEZONE_ASSUMED");
    expect(validateRun(records, manifest).ok).toBe(true);
  });

  it("altın beklenen çıktıyla birebir eşleşir", async () => {
    const { records, manifest } = await runCsv(fixture("temel.csv"));
    const expected = expectedGolden();
    expect(records).toEqual(expected.records);
    expect(manifest).toEqual(expected.manifest);
  });

  it("aynı dosya için kararlı kayıt kimliği üretir", async () => {
    const first = await runCsv(fixture("temel.csv"));
    const second = await runCsv(fixture("temel.csv"));
    expect(first.records.map((record) => record.kayit_id)).toEqual(
      second.records.map((record) => record.kayit_id),
    );
    expect(new Set(first.records.map((record) => record.kayit_id)).size).toBe(2);
  });

  it("tırnaklı alanları doğru okur", async () => {
    const { records } = await runCsv(fixture("tirnakli.csv"), "tirnakli.csv");
    expect(records).toHaveLength(1);
    expect(records[0]?.siniflandirma.kayit_turu).toBe("sesli");
    expect(records[0]?.sure.saniye).toBe(30);
  });
});

describe("CSV inceleme davranışı", () => {
  it("bilinmeyen tür ve yönü incelemeye ayırır", async () => {
    const csv =
      "Tarih;Saat;Arayan;Aranan;Yön;Tür;Süre\n01.02.2026;10:00:00;0555 111 22 33;0555 444 55 66;??;XYZ;00:00:10\n";
    const { records, manifest } = await runCsv(new TextEncoder().encode(csv), "bilinmeyen.csv");
    expect(records[0]?.siniflandirma.kayit_turu).toBe("bilinmiyor");
    expect(records[0]?.siniflandirma.yon).toBe("bilinmiyor");
    expect(records[0]?.kalite.durum).toBe("inceleme");
    expect(records[0]?.kalite.uyari_kodlari).toEqual(
      expect.arrayContaining(["TYPE_CODE_UNKNOWN", "DIRECTION_CODE_UNKNOWN"]),
    );
    expect(manifest.ozet.inceleme_gerektiren_kayit_sayisi).toBe(1);
  });

  it("başlık bulunamazsa açık hata üretir", async () => {
    const csv = "a;b;c\n1;2;3\n";
    const parser = createParser({ adapters: [csvAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("bilinmeyen-baslik.csv", new TextEncoder().encode(csv)),
      profile: telecomTrProfile,
    });
    const errors: string[] = [];
    for await (const event of run.events()) {
      if (event.type === "error") errors.push(event.code);
    }
    expect(errors).toContain("COLUMN_MAPPING_MISSING");
  });

  it("Turkcell hackathon pipe biçimini belgelenen kolonlarla okur", async () => {
    const parser = createParser({ adapters: [csvAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource(
        "turkcell-hackathon.txt",
        new Uint8Array(
          readFileSync(
            new URL("../../../fixtures/golden/csv/turkcell-hackathon.txt", import.meta.url),
          ),
        ),
      ),
      profile: turkcellTrHackathonProfile,
    });
    const records: ExportRecord[] = [];
    for await (const event of run.events()) {
      if (event.type === "record") records.push(toExportRecord(event.record));
    }
    expect(records).toHaveLength(2);
    const first = records[0];
    expect(first?.siniflandirma.kayit_turu).toBe("sesli");
    expect(first?.taraflar.arayan_ham).toBe("12395211");
    expect(first?.taraflar.arayan_e164).toBeNull();
    expect(first?.zaman.baslangic_utc).toBe("2015-04-01T04:14:15.223Z");
    expect(first?.zaman.baslangic_yerel).toBe("2015-04-01T07:14:15.223+03:00");
    expect(first?.sure.ham).toBe("12,5");
    expect(first?.sure.saniye).toBe(13);
    expect(first?.kalite.uyari_kodlari).toEqual(
      expect.arrayContaining([
        "PROFILE_UNVERIFIED",
        "PHONE_NORMALIZATION_DISABLED",
        "DURATION_ROUNDED",
      ]),
    );
    expect(records[1]?.sure.saniye).toBe(30);
    expect(records[1]?.kalite.uyari_kodlari).not.toContain("DURATION_ROUNDED");
  });

  it("deneysel profilde kaydı incelemeye ayırır", async () => {
    const parser = createParser({ adapters: [csvAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("temel.csv", fixture("temel.csv")),
      profile: turkcellTrProfile,
    });
    const records: ExportRecord[] = [];
    for await (const event of run.events()) {
      if (event.type === "record") records.push(toExportRecord(event.record));
    }
    expect(records[0]?.kalite.uyari_kodlari).toContain("PROFILE_UNVERIFIED");
    expect(records[0]?.kalite.durum).toBe("inceleme");
  });

  it("iptal edilen iş tamamlandı olarak sunulmaz", async () => {
    const controller = new AbortController();
    controller.abort();
    const parser = createParser({ adapters: [csvAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("temel.csv", fixture("temel.csv")),
      profile: telecomTrProfile,
      signal: controller.signal,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(events.some((event) => event.type === "error" && event.code === "CANCELLED")).toBe(true);
    expect(events.some((event) => event.type === "complete")).toBe(false);
  });
});
